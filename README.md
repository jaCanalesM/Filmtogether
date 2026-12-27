# FilmTogether

Aplicación web para que dos personas decidan qué película ver. Cada una vota por separado (Me gusta / No me gusta) y, cuando coinciden, se genera un match.

## Tecnologías

| Parte | Carpeta | Stack |
|---|---|---|
| Frontend | `apps/frontend` | Angular 21, Angular Material, signals, RxJS |
| Backend | `apps/backend` | NestJS 11, Prisma 7, JWT |
| Datos | | PostgreSQL y [TMDB](https://www.themoviedb.org) |

## Puesta en marcha

Necesitas Node.js 24, PostgreSQL (o Docker: `docker compose up -d`) y un token de lectura gratuito de [TMDB](https://www.themoviedb.org/settings/api).

**1. Backend**, en http://localhost:3000

```bash
cd apps/backend
npm install
cp .env.example .env    # completa los valores
npm run db:migrate      # crea las tablas
npm run start:dev
```

**2. Frontend**, en http://localhost:4200

```bash
cd apps/frontend
npm install
npm start
```

Para probarlo a solas, abre la segunda sesión en una ventana de incógnito.

### Variables de `apps/backend/.env`

| Variable | Obligatoria | Uso |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a PostgreSQL |
| `JWT_SECRET` | Sí | Firma de las sesiones, mínimo 32 caracteres |
| `TMDB_ACCESS_TOKEN` | Para ver películas | Token de lectura (v4). Sin él, `/api/movies` responde 503 |
| `PORT` | No | Puerto de la API (3000) |
| `FRONTEND_URL` | No | Origen permitido por CORS (`http://localhost:4200`) |

## API

Salvo crear una sala y unirse, todas las rutas requieren `Authorization: Bearer <token>`.

| Ruta | Descripción |
|---|---|
| `POST /api/rooms` | Crea una sala. Cuerpo: `{ "name": "Ana" }` |
| `POST /api/rooms/:code/join` | Une a la segunda persona. Cuerpo: `{ "name": "Beto" }` |
| `GET /api/rooms/current` | Código y participantes |
| `GET /api/movies` | Siguientes películas sin votar |
| `PUT /api/votes/:movieId` | Vota. Cuerpo: `{ "liked": true }`. Indica si hubo match |
| `GET /api/votes?liked=true` | Mis aceptadas (`true`) o rechazadas (`false`) |
| `GET /api/matches` | Matches de la sala |
| `GET /health` | Estado del servicio |

## Decisiones de diseño

- **Sin registro.** Al entrar en una sala se recibe un JWT con el usuario y la sala. Si se borra la sesión del navegador, no se puede recuperar la plaza.
- **Concurrencia.** Unirse y votar bloquean la fila de la sala dentro de una transacción. Así nunca entra una tercera persona ni se pierde un match cuando ambos votan a la vez.
- **Mismo orden para ambos.** Los dos recorren las películas populares en el mismo orden, para que coincidan en las que evalúan.
- **Actualización por sondeo.** El frontend consulta la sala cada 5 segundos. WebSockets está previsto como mejora.

## Pruebas

```bash
# Backend
cd apps/backend
npm test
TEST_DATABASE_URL="postgresql://..." npm run test:e2e   # base de datos aparte, ya migrada

# Frontend
cd apps/frontend
npm test
```

En PowerShell, define antes la variable: `$env:TEST_DATABASE_URL = "postgresql://..."`.
