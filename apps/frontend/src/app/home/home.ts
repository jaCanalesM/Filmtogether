import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Session } from '../core/session';

type Mode = 'create' | 'join';

@Component({
  selector: 'app-home',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly session = inject(Session);

  /** Código del enlace de invitación: /?codigo=ABC234 */
  readonly codigo = input<string>();

  protected readonly mode = signal<Mode>('create');
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(30)]],
    code: ['', [Validators.required, Validators.pattern(/^\s*[a-z0-9]{6}\s*$/i)]],
  });

  ngOnInit() {
    const code = this.codigo();
    if (code) this.form.controls.code.setValue(code.toUpperCase());
    this.setMode(code ? 'join' : 'create');
  }

  protected setMode(mode: Mode) {
    this.mode.set(mode);
    this.error.set('');
    const { code } = this.form.controls;
    if (mode === 'join') code.enable();
    else code.disable();
  }

  protected submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.sending()) return;
    this.sending.set(true);
    this.error.set('');
    const { name, code } = this.form.getRawValue();
    const request =
      this.mode() === 'join'
        ? this.api.joinRoom(code.trim().toUpperCase(), name.trim())
        : this.api.createRoom(name.trim());
    request.subscribe({
      next: (session) => {
        this.session.open(session);
        void this.router.navigateByUrl('/sala');
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.sending.set(false);
      },
    });
  }
}
