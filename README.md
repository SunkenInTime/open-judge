# Open Judge

Open Judge is a minimal judging operations app for hackathons that run on Devpost.
It separates the judge workflow from organizer management:

- Judges enter a hackathon code, identify themselves, search a team, and submit scores.
- Organizers import a Devpost hackathon, define scoring criteria, and monitor rankings.
- Convex owns the data model for hackathons, tracks, criteria, submissions, judge sessions, scores, and rankings.
- WorkOS AuthKit is reserved for organizer/admin auth; judges use simple event codes.

## Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment

Copy `.env.example` to `.env.local` and fill in the values once Convex and WorkOS
projects exist.

```bash
NEXT_PUBLIC_CONVEX_URL=
CONVEX_DEPLOYMENT=
WORKOS_API_KEY=
WORKOS_CLIENT_ID=
WORKOS_COOKIE_PASSWORD=
NEXT_PUBLIC_WORKOS_REDIRECT_URI=http://localhost:3000/callback
```

## Convex

The Convex schema and function contracts live in `convex/`.

First-time setup:

```bash
npx convex dev
```

That command configures the deployment and generates `convex/_generated/*`.
Until a deployment is configured, the Next app still builds because Convex
server files are excluded from the frontend TypeScript build.
