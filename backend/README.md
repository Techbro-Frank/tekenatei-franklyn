# Tekenatei Franklyn API

The backend for tekenateifranklyn.tech, built with NestJS. The website (the
Next.js app in the repo root) sends requests here; this API checks them, does
the work, and talks to the database. Only this API ever touches the database.

## Run it on your machine

```bash
cd backend
npm install
npm run start:dev      # starts on http://localhost:3001 and restarts on every save
```

Open http://localhost:3001 and you should see "Tekenatei Franklyn API is running."

## Other commands

```bash
npm run build          # compile TypeScript into dist/
npm test               # run the unit tests
npm run lint           # check the code style
```

## How the code is organised

- `src/main.ts`: the starting point. Creates the app and starts listening.
- `src/app.module.ts`: the root module. Every feature module gets registered here.
- `src/app.controller.ts`: receives requests (`GET /`) and returns responses.
- `src/app.service.ts`: does the actual work that the controller asks for.

Each new feature (messages, auth, goals) gets its own folder with the same
three parts: a module, a controller and a service.

## Deployment

The API deploys to its own Vercel project (`tekenatei-franklyn-api`) whose Root
Directory is set to `backend`. Vercel detects NestJS and needs no extra config.
The database connection string comes from the `DATABASE_URL` environment
variable, which Vercel adds once the Neon database is connected to that project.
