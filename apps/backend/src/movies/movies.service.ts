import { Injectable } from '@nestjs/common';
import type { Participant } from '../auth/auth.decorators';
import type { Movie } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TmdbService } from '../tmdb/tmdb.service';
import { toMovieView } from './movie.view';

const BATCH_SIZE = 10;

@Injectable()
export class MoviesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tmdb: TmdbService,
  ) {}

  /**
   * Siguientes películas populares sin votar. Ambos participantes recorren el
   * mismo orden, así que acaban evaluando las mismas películas.
   */
  async next({ userId, roomId }: Participant) {
    const votes = await this.prisma.vote.findMany({
      where: { userId, roomId },
      select: { movieId: true },
    });
    // También evita repetidas: TMDB puede devolver la misma en dos páginas.
    const seen = new Set(votes.map(({ movieId }) => movieId));
    const batch: Movie[] = [];

    for (let page = 1, last = 1; page <= last; page++) {
      const { movies, totalPages } = await this.tmdb.popular(page);
      last = totalPages;
      for (const movie of movies) {
        if (seen.has(movie.id)) continue;
        seen.add(movie.id);
        batch.push(movie);
      }
      if (batch.length >= BATCH_SIZE) break;
    }

    const result = batch.slice(0, BATCH_SIZE);
    await this.prisma.movie.createMany({ data: result, skipDuplicates: true });
    return result.map(toMovieView);
  }
}
