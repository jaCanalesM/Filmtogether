import { computed, Injectable, signal } from '@angular/core';
import { RoomSession } from './models';

const STORAGE_KEY = 'filmtogether.session';

interface StoredSession {
  token: string;
  code: string;
}

function read(): StoredSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return value?.token && value?.code ? value : null;
  } catch {
    return null;
  }
}

/** Sesión del participante; se conserva al recargar la página. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly stored = signal(read());
  readonly token = computed(() => this.stored()?.token ?? null);
  readonly code = computed(() => this.stored()?.code ?? null);

  open({ token, room }: RoomSession) {
    const value = { token, code: room.code };
    this.stored.set(value);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }

  close() {
    this.stored.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }
}
