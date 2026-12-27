import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { TmdbService } from '../src/tmdb/tmdb.service';

interface Movie {
  id: number;
}
interface Session {
  token: string;
  room: { code: string; participants: { name: string; isMe: boolean }[] };
}

const catalog = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  title: `Película ${i + 1}`,
  overview: 'Sinopsis',
  posterPath: null,
  releaseDate: '2024-01-01',
  genres: ['Drama'],
}));

describe('FilmTogether (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TmdbService)
      .useValue({
        popular: () => Promise.resolve({ movies: catalog, totalPages: 1 }),
      })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.listen(0);
  });

  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());
  const create = async (name = 'Ana') =>
    (await http().post('/api/rooms').send({ name }).expect(201))
      .body as Session;
  const join = (code: string, name = 'Beto') =>
    http().post(`/api/rooms/${code}/join`).send({ name });
  const get = async <T>({ token }: Session, path: string) =>
    (
      await http()
        .get(`/api${path}`)
        .auth(token, { type: 'bearer' })
        .expect(200)
    ).body as T;
  const vote = ({ token }: Session, movieId: number, liked: unknown) =>
    http()
      .put(`/api/votes/${movieId}`)
      .auth(token, { type: 'bearer' })
      .send({ liked });
  const pair = async () => {
    const a = await create();
    const b = (await join(a.room.code).expect(201)).body as Session;
    await get(a, '/movies'); // registra el catálogo
    return { a, b };
  };
  const ids = (movies: Movie[]) => movies.map(({ id }) => id);

  it('completa el flujo de dos personas hasta el match', async () => {
    const { a, b } = await pair();
    expect(b.room.participants).toEqual([
      { name: 'Ana', isMe: false },
      { name: 'Beto', isMe: true },
    ]);

    expect((await vote(a, 1, true).expect(200)).body).toMatchObject({
      match: false,
    });
    await vote(a, 2, false).expect(200);
    expect((await vote(b, 1, true).expect(200)).body).toMatchObject({
      match: true,
    });
    await vote(b, 2, true).expect(200);

    expect(ids(await get(a, '/matches'))).toEqual([1]);
    expect(ids(await get(b, '/matches'))).toEqual([1]);
    expect(ids(await get(a, '/votes?liked=true'))).toEqual([1]);
    expect(ids(await get(a, '/votes?liked=false'))).toEqual([2]);
    expect(ids(await get(a, '/movies'))).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });

  it('repetir un voto no duplica y cambiarlo deshace el match', async () => {
    const { a, b } = await pair();
    await vote(a, 1, true).expect(200);
    await vote(b, 1, true).expect(200);
    await vote(b, 1, true).expect(200);
    expect(ids(await get(a, '/matches'))).toEqual([1]);
    await vote(b, 1, false).expect(200);
    expect(await get(a, '/matches')).toEqual([]);
  });

  it('no pierde matches con votos simultáneos', async () => {
    const { a, b } = await pair();
    const movies = [1, 2, 3, 4, 5, 6];
    await Promise.all(
      movies.flatMap((id) => [
        vote(a, id, true).expect(200),
        vote(b, id, true).expect(200),
      ]),
    );
    expect(ids(await get(a, '/matches')).sort()).toEqual(movies);
  });

  it('admite solo a una persona más aunque lleguen varias a la vez', async () => {
    const { room } = await create();
    const responses = await Promise.all(
      ['B', 'C', 'D', 'E'].map((name) => join(room.code, name)),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([
      201, 409, 409, 409,
    ]);
  });

  it('acepta el código en minúsculas y rechaza el inexistente', async () => {
    const { room } = await create();
    await join(room.code.toLowerCase()).expect(201);
    await join('000000').expect(404);
  });

  it('aísla las salas entre sí', async () => {
    const first = await pair();
    const second = await pair();
    await vote(first.a, 1, true).expect(200);
    await vote(second.b, 1, true).expect(200);
    expect(await get(first.a, '/matches')).toEqual([]);
    expect(await get(second.a, '/votes?liked=true')).toEqual([]);
  });

  it('exige una sesión válida', async () => {
    for (const path of ['/rooms/current', '/movies', '/votes', '/matches']) {
      await http().get(`/api${path}`).expect(401);
    }
    await http()
      .get('/api/matches')
      .auth('falso', { type: 'bearer' })
      .expect(401);
  });

  it('valida las entradas', async () => {
    await http().post('/api/rooms').send({ name: '   ' }).expect(400);
    await http()
      .post('/api/rooms')
      .send({ name: 'x'.repeat(31) })
      .expect(400);
    const a = await create();
    await vote(a, 1, 'false').expect(400);
    await vote(a, 999999, true).expect(404);
  });

  it('expone /health sin autenticación', () =>
    http().get('/health').expect(200, { status: 'ok' }));
});
