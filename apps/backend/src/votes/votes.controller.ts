import {
  Body,
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentParticipant } from '../auth/auth.decorators';
import type { Participant } from '../auth/auth.decorators';
import { VoteDto } from './vote.dto';
import { VotesService } from './votes.service';

@Controller()
export class VotesController {
  constructor(private readonly votes: VotesService) {}

  @Put('votes/:movieId')
  vote(
    @CurrentParticipant() participant: Participant,
    @Param('movieId', ParseIntPipe) movieId: number,
    @Body() { liked }: VoteDto,
  ) {
    return this.votes.vote(participant, movieId, liked);
  }

  @Get('votes')
  list(
    @CurrentParticipant() participant: Participant,
    @Query('liked', ParseBoolPipe) liked: boolean,
  ) {
    return this.votes.list(participant, liked);
  }

  @Get('matches')
  matches(@CurrentParticipant() participant: Participant) {
    return this.votes.matches(participant);
  }
}
