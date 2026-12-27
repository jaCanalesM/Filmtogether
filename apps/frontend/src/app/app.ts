import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <footer>
      <p>
        Este producto usa la API de
        <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>, pero no está
        avalado ni certificado por TMDB.
      </p>
    </footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }
    footer {
      margin-top: auto;
      padding: 1.5rem 1rem;
      color: var(--text-soft);
      font-size: 0.75rem;
      text-align: center;
    }
  `,
})
export class App {}
