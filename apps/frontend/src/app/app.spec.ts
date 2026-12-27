import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { Movie } from './core/models';
import { Session } from './core/session';

const movie = (id: number): Movie => ({
  id,
  title: `Película ${id}`,
  overview: 'Sinopsis',
  posterUrl: null,
  year: 2024,
  genres: ['Drama'],
});
const room = { code: 'ABC234', participants: [{ name: 'Ana', isMe: true }] };

describe('FilmTogether', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  const url = () => TestBed.inject(Router).url;
  const page = () => harness.fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page().querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;
  const type = (selector: string, value: string) => {
    const field = page().querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
  };
  const openVoting = async (movies: Movie[]) => {
    TestBed.inject(Session).open({ token: 'jwt', room });
    await harness.navigateByUrl('/sala');
    http.expectOne('/api/movies').flush(movies);
    await harness.fixture.whenStable();
  };

  it('sin sesión, /sala redirige al inicio', async () => {
    await harness.navigateByUrl('/sala');
    expect(url()).toBe('/');
  });

  it('crea una sala, guarda la sesión y entra', async () => {
    await harness.navigateByUrl('/');
    type('[formControlName=name]', '  Ana ');
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    const request = http.expectOne('/api/rooms');
    expect(request.request.body).toEqual({ name: 'Ana' });
    request.flush({ token: 'jwt', room });
    await vi.waitFor(() => expect(url()).toBe('/sala'));
    expect(localStorage.getItem('filmtogether.session')).toContain('jwt');
  });

  it('el enlace de invitación rellena el código y muestra el error de la API', async () => {
    await harness.navigateByUrl('/?codigo=abc234');
    type('[formControlName=name]', 'Beto');
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    http
      .expectOne('/api/rooms/ABC234/join')
      .flush({ message: 'La sala ya está completa' }, { status: 409, statusText: 'Conflict' });
    await harness.fixture.whenStable();
    expect(page().querySelector('[role=alert]')?.textContent).toContain('La sala ya está completa');
  });

  it('no envía el formulario sin nombre', async () => {
    await harness.navigateByUrl('/');
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectNone('/api/rooms');
  });

  it('vota con el JWT y pasa a la siguiente película', async () => {
    await openVoting([1, 2, 3, 4, 5, 6].map(movie));
    expect(page().querySelector('h1')?.textContent).toBe('Película 1');
    button('Me gusta').click();
    button('Me gusta').click(); // doble clic: un solo voto
    const vote = http.expectOne('/api/votes/1');
    expect(vote.request.body).toEqual({ liked: true });
    expect(vote.request.headers.get('Authorization')).toBe('Bearer jwt');
    vote.flush({ movieId: 1, liked: true, match: false });
    await harness.fixture.whenStable();
    expect(page().querySelector('h1')?.textContent).toBe('Película 2');
  });

  it('mantiene la película si el voto falla', async () => {
    await openVoting([1, 2].map(movie));
    button('No me gusta').click();
    http.expectOne('/api/votes/1').flush(null, { status: 500, statusText: 'Error' });
    await harness.fixture.whenStable();
    expect(page().querySelector('h1')?.textContent).toBe('Película 1');
    expect(page().querySelector('[role=alert]')).toBeTruthy();
  });

  it('avisa del match', async () => {
    await openVoting([1, 2].map(movie));
    button('Me gusta').click();
    http.expectOne('/api/votes/1').flush({ movieId: 1, liked: true, match: true });
    await harness.fixture.whenStable();
    expect(document.querySelector('mat-dialog-container')?.textContent).toContain('Película 1');
  });

  it('un 401 cierra la sesión y vuelve al inicio', async () => {
    await openVoting([1].map(movie));
    button('Me gusta').click();
    http.expectOne('/api/votes/1').flush(null, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() => expect(url()).toBe('/'));
    expect(TestBed.inject(Session).token()).toBeNull();
  });
});
