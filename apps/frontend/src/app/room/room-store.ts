import { inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, exhaustMap, filter, forkJoin, Subject, timer } from 'rxjs';
import { Api } from '../core/api';
import { Movie, Room } from '../core/models';

const POLL_INTERVAL_MS = 5000;

/** Estado compartido de la sala, actualizado por sondeo mientras está abierta. */
@Injectable()
export class RoomStore {
  private readonly api = inject(Api);
  private readonly announced = new Set<number>();
  private loaded = false;

  readonly room = signal<Room | null>(null);
  readonly matches = signal<Movie[]>([]);
  readonly offline = signal(false);

  /** Matches que ha completado el compañero con su voto. */
  readonly partnerMatch = new Subject<Movie>();

  constructor() {
    timer(0, POLL_INTERVAL_MS)
      .pipe(
        filter(() => !document.hidden),
        exhaustMap(() =>
          forkJoin({ room: this.api.room(), matches: this.api.matches() }).pipe(
            catchError(() => {
              this.offline.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ room, matches }) => {
        this.offline.set(false);
        this.room.set(room);
        this.matches.set(matches);
        const fresh = matches.filter(({ id }) => !this.announced.has(id));
        fresh.forEach(({ id }) => this.announced.add(id));
        // La primera carga trae matches antiguos: no son novedad.
        if (this.loaded) fresh.forEach((movie) => this.partnerMatch.next(movie));
        this.loaded = true;
      });
  }

  /** Registra un match propio. Devuelve false si el sondeo ya lo había anunciado. */
  addMatch(movie: Movie): boolean {
    if (this.announced.has(movie.id)) return false;
    this.announced.add(movie.id);
    this.matches.update((matches) => [movie, ...matches]);
    return true;
  }
}
