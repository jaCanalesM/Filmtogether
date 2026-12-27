import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentParticipant, Public } from '../auth/auth.decorators';
import type { Participant } from '../auth/auth.decorators';
import { ParticipantDto } from './participant.dto';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post()
  create(@Body() { name }: ParticipantDto) {
    return this.rooms.create(name);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post(':code/join')
  join(@Param('code') code: string, @Body() { name }: ParticipantDto) {
    return this.rooms.join(code, name);
  }

  @Get('current')
  current(@CurrentParticipant() participant: Participant) {
    return this.rooms.current(participant);
  }
}
