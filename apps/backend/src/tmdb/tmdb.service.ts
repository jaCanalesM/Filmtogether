import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Movie } from '../generated/prisma/client';

interface TmdbMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  release_date?: string;
  genre_ids: number[];
}

export interface MoviePage {
  movies: Movie[];
  totalPages: number;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 8000;
/** TMDB no sirve páginas más allá de la 500. */
const MAX_PAGES = 500;

@Injectable()
export class TmdbService {
  private readonly logger = new Logger(TmdbService.name);
  private readonly cache = new Map<
    string,
    { expiresAt: number; value: Promise<unknown> }
  >();

  constructor(private readonly config: ConfigService) {}

  async popular(page: number): Promise<MoviePage> {
    const [list, { genres }] = await Promise.all([
      this.get<{ results: TmdbMovie[]; total_pages: number }>(
        `/movie/popular?language=es-ES&page=${page}`,
      ),
      this.get<{ genres: { id: number; name: string }[] }>(
        '/genre/movie/list?language=es-ES',
      ),
    ]);
    const genreNames = new Map(genres.map(({ id, name }) => [id, name]));
    return {
      totalPages: Math.min(list.total_pages, MAX_PAGES),
      movies: list.results.map((movie) => ({
        id: movie.id,
        title: movie.title,
        overview: movie.overview,
        posterPath: movie.poster_path,
        releaseDate: movie.release_date || null,
        genres: movie.genre_ids.flatMap((id) => genreNames.get(id) ?? []),
      })),
    };
  }

  private get<T>(path: string): Promise<T> {
    const cached = this.cache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as Promise<T>;
    }
    const value = this.request<T>(path);
    this.cache.set(path, { expiresAt: Date.now() + CACHE_TTL_MS, value });
    // Un fallo no debe quedarse en caché.
    value.catch(() => this.cache.delete(path));
    return value;
  }

  private async request<T>(path: string): Promise<T> {
    const token = this.config.get<string>('TMDB_ACCESS_TOKEN');
    if (!token) {
      throw new ServiceUnavailableException(
        'Falta configurar TMDB_ACCESS_TOKEN en el servidor',
      );
    }
    const baseUrl = this.config.get<string>(
      'TMDB_BASE_URL',
      'https://api.themoviedb.org/3',
    );
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()) as T;
    } catch (error) {
      this.logger.error(`TMDB ${path}: ${String(error)}`);
      throw new BadGatewayException(
        'No se pudieron obtener las películas de TMDB',
      );
    }
  }
}
