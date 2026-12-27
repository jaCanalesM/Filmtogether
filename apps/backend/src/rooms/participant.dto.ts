import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class ParticipantDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'El nombre es obligatorio' })
  @Length(1, 30, { message: 'El nombre debe tener entre 1 y 30 caracteres' })
  name: string;
}
