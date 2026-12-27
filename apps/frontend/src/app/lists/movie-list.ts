import { Component, input } from '@angular/core';
import { Movie } from '../core/models';

@Component({
  selector: 'app-movie-list',
  template: `
    @if (movies().length) {
      <ul>
        @for (movie of movies(); track movie.id) {
          <li>
            <div class="poster">
              @if (movie.posterUrl; as poster) {
                <img [src]="poster" alt="" loading="lazy" />
              }
            </div>
            <strong>{{ movie.title }}</strong>
            @if (movie.year) {
              <span>{{ movie.year }}</span>
            }
          </li>
        }
      </ul>
    } @else {
      <p>{{ empty() }}</p>
    }
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
      gap: 1.5rem 1rem;
      margin: 0;
      padding: 1.5rem 0;
      list-style: none;
    }
    li {
      display: grid;
      align-content: start;
      line-height: 1.3;
    }
    .poster {
      aspect-ratio: 2 / 3;
      margin-bottom: 0.5rem;
      overflow: hidden;
      border-radius: 0.375rem;
      background: var(--ink-raised);
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    span,
    p {
      color: var(--text-soft);
    }
    p {
      padding-block: 3rem;
      text-align: center;
    }
  `,
})
export class MovieList {
  readonly movies = input.required<Movie[]>();
  readonly empty = input.required<string>();
}
