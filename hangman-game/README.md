# Hangman Game

React + Express Hangman game with account-based player tracking.

## Features

- Sign up and log in with `name + PIN`
- Duplicate names are blocked at signup
- Logout and log back in during the same session
- Change display name while logged in
- Progress is saved by player account id
- Wins, losses, and win percentage tracking
- Docker support with DynamoDB Local

## Prerequisites

- Node.js 20+
- npm
- Docker Desktop (for Docker run path)

## Quick Start (Local Dev)

Run from the project root (`hangman-game`).

```bash
npm install
npm run dev
```

Open:

- `http://localhost:5173`

Notes:

- Vite frontend runs on `5173`.
- API server runs on `3001`.
- Vite proxies `/api` to `http://localhost:3001`.
- Local dev defaults to in-memory store unless Dynamo env vars are set.

## Quick Start (Docker)

Run from the project root (`hangman-game`).

```bash
docker compose up --build -d
docker compose ps
```

Open:

- `http://127.0.0.1:3001`

Useful Docker commands:

```bash
docker compose logs -f app
docker compose down
```

What starts:

- `app` (Express server serving API + built frontend)
- `dynamodb-local` on port `8000`

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `POST` | `/api/auth/signup` | Create account |
| `POST` | `/api/auth/login` | Login |
| `GET` | `/api/players/:id` | Get player profile |
| `PATCH` | `/api/players/:id/name` | Change display name |
| `PUT` | `/api/players/:id` | Update wins/losses |

## Environment Variables

Main variables used by the server:

```env
PORT=3001
AWS_REGION=us-east-1
DYNAMO_TABLE_NAME=HangmanPlayers
DYNAMO_ENDPOINT=http://dynamodb-local:8000
AUTO_CREATE_TABLE=true
USE_DYNAMO=true
```

## Test and Lint

```bash
npm test
npm run lint
```

## Troubleshooting

### Page cannot be reached

1. Make sure containers are up:

```bash
docker compose ps
```

2. Check app logs:

```bash
docker compose logs --tail=100 app
```

3. Check health endpoint:

- `http://127.0.0.1:3001/api/health`

4. Use absolute project path in terminal before running compose:

```powershell
Set-Location "C:\Users\rakes\Downloads\HangMAN\hangman-game"
docker compose up --build -d
```

### Port 3001 already in use

1. Stop conflicting process, or
2. Change mapping in `docker-compose.yml` from `3001:3001` to `3002:3001`, then run:

```bash
docker compose down
docker compose up --build -d
```

Then open `http://127.0.0.1:3002`.

## Re-Run Commands

Use these when you need to restart the app quickly.

### Re-run Local Dev

```bash
# from hangman-game
npm run dev
```

If a previous local process is still running and ports are stuck:

```bash
# stop old local servers with Ctrl+C first, then run again
npm run dev
```

### Re-run Docker (normal)

```bash
# from hangman-game
docker compose down
docker compose up --build -d
docker compose ps
```

### Re-run Docker (hard reset)

Use this if containers are broken or stuck.

```bash
# from hangman-game
docker compose down --remove-orphans
docker compose up --build -d
docker compose ps
docker compose logs --tail=80 app
```

### Re-run Docker on a Different Port

If 3001 is in use, update `docker-compose.yml` port mapping to `3002:3001`, then run:

```bash
docker compose down
docker compose up --build -d
```

Open `http://127.0.0.1:3002`.