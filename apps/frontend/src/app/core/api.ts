import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Movie, Room, RoomSession, VoteResult } from './models';

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  createRoom(name: string) {
    return this.http.post<RoomSession>('/api/rooms', { name });
  }

  joinRoom(code: string, name: string) {
    return this.http.post<RoomSession>(`/api/rooms/${encodeURIComponent(code)}/join`, { name });
  }

  room() {
    return this.http.get<Room>('/api/rooms/current');
  }

  nextMovies() {
    return this.http.get<Movie[]>('/api/movies');
  }

  vote(movieId: number, liked: boolean) {
    return this.http.put<VoteResult>(`/api/votes/${movieId}`, { liked });
  }

  votes(liked: boolean) {
    return this.http.get<Movie[]>('/api/votes', { params: { liked } });
  }

  matches() {
    return this.http.get<Movie[]>('/api/matches');
  }
}

/** Convierte un error HTTP en un mensaje que se puede mostrar. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 429) return 'Demasiados intentos. Espera un minuto y prueba de nuevo.';
    const message: unknown = error.error?.message;
    if (error.status !== 500 && message) {
      return Array.isArray(message) ? message.join('. ') : String(message);
    }
  }
  return 'No pudimos conectar con el servidor. Prueba de nuevo en un momento.';
}
