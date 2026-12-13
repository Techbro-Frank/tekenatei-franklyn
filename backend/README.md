# Tekenatei Franklyn API

The backend for tekenateifranklyn.tech, built with NestJS. The website (the
Next.js app in the repo root) sends requests here; this API checks them, does
the work, and talks to the database. Only this API ever touches the database.

## Run it on your machine

```bash
cd backend
npm install
cp .env.example .env   # then paste your Neon DATABASE_URL into .env
npm run start:dev      # starts on http://localhost:3001 and restarts on every save
```

Open http://localhost:3001 and you should see "Tekenatei Franklyn API is running."

## Other commands

```bash
npm run build          # compile TypeScript into dist/
npm test               # run the unit tests
npm run test:e2e       # run the API end to end against an in-memory Postgres
npm run lint           # check the code style
```

## The database

- `src/db/schema.ts` is the schema: the blueprint of every table and column.
- `drizzle/` holds the migrations: SQL files that turn the schema into real tables.
- Changed the schema? Run `npm run db:generate` to write a new migration, read
  the SQL it made, then `npm run db:migrate` to apply it to the database in `.env`.
- Every Vercel deploy applies new migrations automatically before building.
- `npm run db:studio` opens a browser view of your tables and rows.

## Endpoints

| Method | Path        | What it does                                  |
| ------ | ----------- | --------------------------------------------- |
| GET    | `/`         | Health check: says the API is running         |
| POST   | `/messages` | Saves a contact-form message (name, email, organisation?, topic, body) |

## How the code is organised

- `src/main.ts`: the starting point. Creates the app and starts listening.
- `src/app.module.ts`: the root module. Every feature module gets registered here.
- `src/app.controller.ts`: receives requests (`GET /`) and returns responses.
- `src/app.service.ts`: does the actual work that the controller asks for.
- `src/setup.ts`: CORS (which websites may call the API) and request validation.
- `src/db/`: the schema and the shared database connection.
- `src/messages/`: the contact-messages feature (module, controller, service, DTO).

Each new feature (messages, auth, goals) gets its own folder with the same
three parts: a module, a controller and a service.

## Deployment

The API deploys to its own Vercel project (`tekenatei-franklyn-api`) whose Root
Directory is set to `backend`. Vercel detects NestJS and needs no extra config.
The database connection string comes from the `DATABASE_URL` environment
variable, which Vercel adds once the Neon database is connected to that project.
