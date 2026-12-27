import type { Movie } from '../generated/prisma/client';

const POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w500';

/** Forma en que la API expone una película. */
export function toMovieView(movie: Movie) {
  return {
    id: movie.id,
    title: movie.title,
    overview: movie.overview,
    posterUrl: movie.posterPath && `${POSTER_BASE_URL}${movie.posterPath}`,
    year: movie.releaseDate ? Number(movie.releaseDate.slice(0, 4)) : null,
    genres: movie.genres,
  };
}
