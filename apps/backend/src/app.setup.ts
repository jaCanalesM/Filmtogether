import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Configuración HTTP compartida entre el arranque real y las pruebas e2e. */
export function setupApp(app: INestApplication) {
  app.setGlobalPrefix('api', { exclude: ['health'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:4200',
  });
  app.enableShutdownHooks();
}
