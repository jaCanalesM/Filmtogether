import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Participant } from '../auth/auth.decorators';
import { generateRoomCode } from './room-code';

export const ROOM_CAPACITY = 2;
const MAX_CODE_ATTEMPTS = 5;

@Injectable()
export class RoomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async create(name: string) {
    for (let attempt = 1; ; attempt++) {
      try {
        const room = await this.prisma.room.create({
          data: {
            code: generateRoomCode(),
            users: { create: { user: { create: { name } } } },
          },
          include: { users: true },
        });
        return this.openSession({
          userId: room.users[0].userId,
          roomId: room.id,
        });
      } catch (error) {
        const codeTaken =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002';
        if (!codeTaken || attempt === MAX_CODE_ATTEMPTS) throw error;
      }
    }
  }

  async join(code: string, name: string) {
    const participant = await this.prisma.$transaction(async (tx) => {
      // El bloqueo impide que dos personas ocupen a la vez la última plaza.
      const [room] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Room" WHERE code = ${code.toUpperCase()} FOR UPDATE`;
      if (!room)
        throw new NotFoundException('No existe una sala con ese código');

      const occupied = await tx.roomUser.count({ where: { roomId: room.id } });
      if (occupied >= ROOM_CAPACITY) {
        throw new ConflictException('La sala ya está completa');
      }
      const user = await tx.user.create({
        data: { name, rooms: { create: { roomId: room.id } } },
      });
      return { userId: user.id, roomId: room.id };
    });
    return this.openSession(participant);
  }

  async current({ userId, roomId }: Participant) {
    const room = await this.prisma.room.findFirst({
      where: { id: roomId, users: { some: { userId } } },
      include: {
        users: { include: { user: true }, orderBy: { joinedAt: 'asc' } },
      },
    });
    if (!room) throw new UnauthorizedException('La sala ya no existe');
    return {
      code: room.code,
      participants: room.users.map(({ user }) => ({
        name: user.name,
        isMe: user.id === userId,
      })),
    };
  }

  private async openSession(participant: Participant) {
    const [token, room] = await Promise.all([
      this.jwt.signAsync({ ...participant }),
      this.current(participant),
    ]);
    return { token, room };
  }
}
