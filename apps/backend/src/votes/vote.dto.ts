import { IsBoolean } from 'class-validator';

export class VoteDto {
  @IsBoolean({ message: 'liked debe ser true o false' })
  liked: boolean;
}
