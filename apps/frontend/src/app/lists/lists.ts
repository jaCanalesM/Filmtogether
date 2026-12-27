import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { forkJoin } from 'rxjs';
import { Api, errorMessage } from '../core/api';
import { Movie } from '../core/models';
import { RoomStore } from '../room/room-store';
import { MovieList } from './movie-list';

@Component({
  selector: 'app-lists',
  imports: [MatButtonModule, MatProgressSpinnerModule, MatTabsModule, MovieList],
  template: `
    @if (votes(); as votes) {
      <mat-tab-group>
        <mat-tab [label]="'Matches (' + store.matches().length + ')'">
          <app-movie-list
            [movies]="store.matches()"
            empty="Todavía no hay matches. Aparecerán cuando a los dos les guste la misma película."
          />
        </mat-tab>
        <mat-tab [label]="'Aceptadas (' + votes.liked.length + ')'">
          <app-movie-list [movies]="votes.liked" empty="Aún no has dado Me gusta a ninguna." />
        </mat-tab>
        <mat-tab [label]="'Rechazadas (' + votes.disliked.length + ')'">
          <app-movie-list [movies]="votes.disliked" empty="Aún no has rechazado ninguna." />
        </mat-tab>
      </mat-tab-group>
    } @else if (error()) {
      <div class="state">
        <p class="error" role="alert">{{ error() }}</p>
        <button matButton="outlined" type="button" (click)="load()">Reintentar</button>
      </div>
    } @else {
      <div class="state"><mat-spinner diameter="40" aria-label="Cargando listas" /></div>
    }
  `,
  styles: `
    /* Las tres pestañas deben caber en un móvil sin desplazarse. */
    mat-tab-group {
      --mat-tab-label-text-tracking: 0;
    }
    ::ng-deep app-lists .mat-mdc-tab.mdc-tab {
      min-width: 0;
      padding-inline: 0.5rem;
    }
    .state {
      display: grid;
      gap: 1rem;
      place-items: center;
      padding-block: 5rem;
    }
  `,
})
export class Lists {
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly store = inject(RoomStore);

  protected readonly votes = signal<{ liked: Movie[]; disliked: Movie[] } | null>(null);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load() {
    this.error.set('');
    forkJoin({ liked: this.api.votes(true), disliked: this.api.votes(false) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (votes) => this.votes.set(votes),
        error: (error: unknown) => this.error.set(errorMessage(error)),
      });
  }
}
