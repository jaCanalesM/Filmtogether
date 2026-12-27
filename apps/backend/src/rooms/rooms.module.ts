import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';

@Module({
  // Frena la creación masiva de salas y la búsqueda de códigos por fuerza bruta.
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }])],
  controllers: [RoomsController],
  providers: [RoomsService],
})
export class RoomsModule {}
