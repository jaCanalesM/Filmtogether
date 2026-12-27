import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Movie } from '../core/models';

@Component({
  selector: 'app-match-dialog',
  imports: [MatButtonModule, MatDialogModule, RouterLink],
  template: `
    <h2 mat-dialog-title>¡Es un match!</h2>
    <mat-dialog-content>
      @if (movie.posterUrl; as poster) {
        <img [src]="poster" alt="" />
      }
      <p>
        A los dos les gusta <strong>{{ movie.title }}</strong
        >.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <a matButton mat-dialog-close routerLink="/sala/listas">Ver matches</a>
      <button matButton="filled" mat-dialog-close cdkFocusInitial>Seguir votando</button>
    </mat-dialog-actions>
  `,
  styles: `
    mat-dialog-content {
      display: grid;
      gap: 1rem;
      justify-items: center;
      text-align: center;
    }
    img {
      max-height: 45dvh;
      max-width: 100%;
      border-radius: 0.5rem;
    }
  `,
})
export class MatchDialog {
  protected readonly movie = inject<Movie>(MAT_DIALOG_DATA);
}
