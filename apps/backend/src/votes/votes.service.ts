import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Participant } from '../auth/auth.decorators';
import { toMovieView } from '../movies/movie.view';
import { PrismaService } from '../prisma/prisma.service';
import { ROOM_CAPACITY } from '../rooms/rooms.service';

@Injectable()
export class VotesService {
  constructor(private readonly prisma: PrismaService) {}

  vote({ userId, roomId }: Participant, movieId: number, liked: boolean) {
    return this.prisma.$transaction(async (tx) => {
      // Votos de la misma sala en serie: si ambos dan Like a la vez, el
      // segundo ve el voto del primero y el match no se pierde.
      const [room] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Room" WHERE id = ${roomId}::uuid FOR UPDATE`;
      if (!room) throw new UnauthorizedException('La sala ya no existe');

      const movie = await tx.movie.findUnique({ where: { id: movieId } });
      if (!movie) throw new NotFoundException('Película no encontrada');

      await tx.vote.upsert({
        where: { roomId_userId_movieId: { roomId, userId, movieId } },
        create: { roomId, userId, movieId, liked },
        update: { liked },
      });

      const likes = await tx.vote.count({
        where: { roomId, movieId, liked: true },
      });
      const match = likes === ROOM_CAPACITY;
      if (match) {
        await tx.match.upsert({
          where: { roomId_movieId: { roomId, movieId } },
          create: { roomId, movieId },
          update: {},
        });
      } else {
        // Un Like cambiado a Dislike deshace el match.
        await tx.match.deleteMany({ where: { roomId, movieId } });
      }
      return { movieId, liked, match };
    });
  }

  async list({ userId, roomId }: Participant, liked: boolean) {
    const votes = await this.prisma.vote.findMany({
      where: { userId, roomId, liked },
      include: { movie: true },
      orderBy: { updatedAt: 'desc' },
    });
    return votes.map(({ movie }) => toMovieView(movie));
  }

  async matches({ roomId }: Participant) {
    const matches = await this.prisma.match.findMany({
      where: { roomId },
      include: { movie: true },
      orderBy: { matchedAt: 'desc' },
    });
    return matches.map(({ movie }) => toMovieView(movie));
  }
}
