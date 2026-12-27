import type { PrismaService } from '../prisma/prisma.service';
import type { TmdbService } from '../tmdb/tmdb.service';
import { MoviesService } from './movies.service';

const movie = (id: number) => ({
  id,
  title: `Película ${id}`,
  overview: '',
  posterPath: `/${id}.jpg`,
  releaseDate: '2020-05-01',
  genres: [],
});
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

function setup(voted: number[], pages: number[][]) {
  const createMany = jest.fn();
  const popular = jest.fn((page: number) =>
    Promise.resolve({
      movies: pages[page - 1].map(movie),
      totalPages: pages.length,
    }),
  );
  const prisma = {
    vote: {
      findMany: () => Promise.resolve(voted.map((movieId) => ({ movieId }))),
    },
    movie: { createMany },
  };
  const service = new MoviesService(
    prisma as unknown as PrismaService,
    { popular } as unknown as TmdbService,
  );
  const next = async () =>
    (await service.next({ userId: 'u', roomId: 'r' })).map(({ id }) => id);
  return { next, popular, service };
}

describe('MoviesService', () => {
  it('devuelve un lote de 10 sin pedir páginas de más', async () => {
    const { next, popular } = setup([], [range(1, 20), range(21, 40)]);
    expect(await next()).toEqual(range(1, 10));
    expect(popular).toHaveBeenCalledTimes(1);
  });

  it('omite las votadas y continúa en la página siguiente', async () => {
    const { next } = setup(range(1, 15), [range(1, 20), range(21, 40)]);
    expect(await next()).toEqual(range(16, 25));
  });

  it('no repite una película presente en dos páginas', async () => {
    const { next } = setup([], [range(1, 5), range(5, 8)]);
    expect(await next()).toEqual(range(1, 8));
  });

  it('devuelve una lista vacía cuando ya no quedan', async () => {
    const { next } = setup(range(1, 5), [range(1, 5)]);
    expect(await next()).toEqual([]);
  });

  it('expone póster completo y año', async () => {
    const { service } = setup([], [[1]]);
    const [first] = await service.next({ userId: 'u', roomId: 'r' });
    expect(first).toMatchObject({
      posterUrl: 'https://image.tmdb.org/t/p/w500/1.jpg',
      year: 2020,
    });
  });
});
