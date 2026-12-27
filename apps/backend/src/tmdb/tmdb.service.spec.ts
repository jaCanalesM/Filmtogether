import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TmdbService } from './tmdb.service';

const list = {
  total_pages: 900,
  results: [
    {
      id: 1,
      title: 'Uno',
      overview: '',
      poster_path: null,
      release_date: '',
      genre_ids: [10, 99],
    },
  ],
};
const genres = { genres: [{ id: 10, name: 'Drama' }] };

describe('TmdbService', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const respond = (input: unknown) =>
    Promise.resolve(
      Response.json(String(input).includes('/genre/') ? genres : list),
    );
  const service = (env: Record<string, string>) =>
    new TmdbService(new ConfigService(env));

  beforeEach(() => fetchMock.mockReset().mockImplementation(respond));
  afterAll(() => fetchMock.mockRestore());

  it('traduce la respuesta y limita las páginas a 500', async () => {
    const page = await service({ TMDB_ACCESS_TOKEN: 't' }).popular(1);
    expect(page).toEqual({
      totalPages: 500,
      movies: [
        {
          id: 1,
          title: 'Uno',
          overview: '',
          posterPath: null,
          releaseDate: null,
          genres: ['Drama'],
        },
      ],
    });
  });

  it('reutiliza la caché', async () => {
    const tmdb = service({ TMDB_ACCESS_TOKEN: 't' });
    await tmdb.popular(1);
    await tmdb.popular(1);
    expect(fetchMock).toHaveBeenCalledTimes(2); // lista + géneros
  });

  it('responde 503 sin token y no llama a TMDB', async () => {
    await expect(service({}).popular(1)).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('responde 502 si TMDB falla y reintenta en la siguiente petición', async () => {
    const tmdb = service({ TMDB_ACCESS_TOKEN: 't' });
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response('', { status: 401 })),
    );
    await expect(tmdb.popular(1)).rejects.toThrow(BadGatewayException);
    fetchMock.mockImplementation(respond);
    await expect(tmdb.popular(1)).resolves.toBeDefined();
  });
});
