import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Api, errorMessage } from '../core/api';
import { Movie } from '../core/models';
import { RoomStore } from '../room/room-store';
import { MatchDialog } from './match-dialog';

/** Con cuántas películas restantes se pide el siguiente lote. */
const REFILL_THRESHOLD = 3;

@Component({
  selector: 'app-vote',
  imports: [MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './vote.html',
  styleUrl: './vote.scss',
  host: {
    '(document:keydown.arrowleft)': 'voteWithKey(false, $event)',
    '(document:keydown.arrowright)': 'voteWithKey(true, $event)',
  },
})
export class Vote {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly store = inject(RoomStore);

  private readonly queue = signal<Movie[]>([]);
  /** Evita que un lote pedido antes de votar devuelva lo ya votado. */
  private readonly voted = new Set<number>();
  private exhausted = false;

  protected readonly movie = computed<Movie | undefined>(() => this.queue()[0]);
  protected readonly upcomingPoster = computed(() => this.queue()[1]?.posterUrl);
  protected readonly loading = signal(false);
  protected readonly sending = signal(false);
  protected readonly loadError = signal('');
  protected readonly voteError = signal('');

  constructor() {
    this.load();
  }

  protected load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.loadError.set('');
    this.api
      .nextMovies()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (movies) => {
          this.exhausted = movies.length === 0;
          this.queue.update((queue) => {
            const known = new Set([...this.voted, ...queue.map(({ id }) => id)]);
            return [...queue, ...movies.filter(({ id }) => !known.has(id))];
          });
          this.loading.set(false);
          // El lote pudo quedar obsoleto si se votó todo mientras llegaba.
          if (!this.movie() && !this.exhausted) this.load();
        },
        error: (error: unknown) => {
          this.loadError.set(errorMessage(error));
          this.loading.set(false);
        },
      });
  }

  protected vote(liked: boolean) {
    const movie = this.movie();
    if (!movie || this.sending()) return;
    this.sending.set(true);
    this.voteError.set('');
    this.api.vote(movie.id, liked).subscribe({
      next: ({ match }) => {
        this.sending.set(false);
        this.voted.add(movie.id);
        this.queue.update((queue) => queue.slice(1));
        const isNews = match && this.store.addMatch(movie);
        if (this.destroyRef.destroyed) return;
        if (isNews) this.dialog.open(MatchDialog, { data: movie, maxWidth: '24rem' });
        if (this.queue().length <= REFILL_THRESHOLD && !this.exhausted) this.load();
      },
      error: (error: unknown) => {
        this.sending.set(false);
        this.voteError.set(errorMessage(error));
      },
    });
  }

  protected voteWithKey(liked: boolean, event: Event) {
    // Mantener pulsada la tecla no debe votar en cadena.
    if ((event as KeyboardEvent).repeat || this.dialog.openDialogs.length) return;
    event.preventDefault();
    this.vote(liked);
  }
}
