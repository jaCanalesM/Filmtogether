import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';

/** Identidad del participante: un usuario dentro de una sala concreta. */
export interface Participant {
  userId: string;
  roomId: string;
}

export type AuthenticatedRequest = Request & { participant?: Participant };

export const IS_PUBLIC = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const CurrentParticipant = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().participant,
);
