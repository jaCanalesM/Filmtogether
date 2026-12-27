import { Controller, Get } from '@nestjs/common';
import { CurrentParticipant } from '../auth/auth.decorators';
import type { Participant } from '../auth/auth.decorators';
import { MoviesService } from './movies.service';

@Controller('movies')
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}

  @Get()
  next(@CurrentParticipant() participant: Participant) {
    return this.movies.next(participant);
  }
}
