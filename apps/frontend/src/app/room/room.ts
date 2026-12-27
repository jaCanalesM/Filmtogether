import { Clipboard } from '@angular/cdk/clipboard';
import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from '../core/session';
import { RoomStore } from './room-store';

@Component({
  selector: 'app-room',
  imports: [MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
  providers: [RoomStore],
  templateUrl: './room.html',
  styleUrl: './room.scss',
})
export class RoomPage {
  private readonly clipboard = inject(Clipboard);
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly store = inject(RoomStore);

  protected readonly code = this.session.code;
  protected readonly partner = computed(() =>
    this.store.room()?.participants.find(({ isMe }) => !isMe),
  );

  constructor() {
    this.store.partnerMatch.pipe(takeUntilDestroyed()).subscribe((movie) => {
      this.snackBar
        .open(`¡Match! A los dos les gusta ${movie.title}`, 'Ver', {
          duration: 6000,
          verticalPosition: 'top', // abajo taparía los botones de voto
        })
        .onAction()
        .subscribe(() => void this.router.navigateByUrl('/sala/listas'));
    });
  }

  protected copyInvite() {
    const copied = this.clipboard.copy(`${location.origin}/?codigo=${this.code()}`);
    this.snackBar.open(
      copied ? 'Enlace de invitación copiado' : `Comparte este código: ${this.code()}`,
      undefined,
      { duration: 3000, verticalPosition: 'top' },
    );
  }

  protected leave() {
    if (!confirm('Si sales, no podrás volver a esta sala. ¿Quieres salir?')) return;
    this.session.close();
    void this.router.navigateByUrl('/');
  }
}
