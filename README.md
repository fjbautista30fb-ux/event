# Brain Collision

A web system for running school competition events over a local network. It combines two tools: a live team quiz and a pageant judging system. One computer runs the server, and everyone else joins from a browser on the same Wi-Fi.

## Features

### Team quiz

- Teams sign in with a 6-character access code.
- The quizmaster moves through questions and sets a countdown for each one.
- New questions and timers reach team screens live.
- Teams choose an answer and submit it when the countdown ends. Answers are graded automatically.
- A ranking page totals each team's points.
- If a team leaves the quiz page during a question, the team sees a warning and the quizmaster sees a count of how often it happened.

### Pageant judging

- Judges sign in with their own access code and score each participant per criterion.
- Scores cannot exceed the maximum points of a criterion.
- Organizers manage participants, judges, rubrics and criteria.
- The facilitator page shows rankings per criterion, per category and overall, with printable views.

## Built with

- Next.js 16 (App Router) and React 19
- TypeScript
- Socket.io for live updates, on a custom Node server ([server.js](server.js))
- Prisma with SQLite
- Tailwind CSS 4 and Radix UI
- TanStack Query and Table, React Hook Form, Zod

## Getting started

You need Node.js 20.9 or newer.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```
   DATABASE_URL="file:./data/database.db"
   ```

3. Create the database:

   ```bash
   npx prisma db push
   ```

   Use `db push` here. The files in `prisma/migrations` are behind the current schema.

4. Start the server:

   ```bash
   npm run dev
   ```

5. Open <http://localhost:3000>. The terminal also prints the address that other devices on your network can use.

For an event, use the production build:

```bash
npm run build
npm start
```

See [HOSTING.md](HOSTING.md) for network and firewall help.

## Adding data

A new database is empty. Most records can be added from the pages listed below. Contests, pageant categories and the links between categories and rubrics have no page yet, so add them with Prisma Studio:

```bash
npm run prisma:studio
```

- `Contest`: create one and leave `is_active` on. Teams see questions from the first active contest.
- `PageantCategory`: create each category.
- `CategoryRubric`: link each category to a rubric.

Criteria are inactive when created. Activate them so judges can see them.

## Pages

| Page | For | Purpose |
|---|---|---|
| `/` | Teams | Enter an access code and take the quiz |
| `/question-control` | Quizmaster | Run questions and timers |
| `/question-management` | Organizer | Create multiple-choice questions |
| `/team-management` | Organizer | Manage teams and access codes |
| `/ranking` | Audience | Team standings |
| `/judge` | Judges | Score participants |
| `/judge-management` | Organizer | Manage judges |
| `/participant-management` | Organizer | Manage participants |
| `/rubric` | Organizer | Manage rubrics and criteria |
| `/facilitator-ako` | Facilitator | View and print pageant results |
| `/user-management` | Organizer | Manage user accounts |

## Known limitations

This was built for a trusted local network. Do not expose it to the internet as it is.

- The management pages and API have no login. User accounts can be created, but nothing checks them yet.
- Correct answers are sent to the team's browser, and the timer and single-submission rule are enforced only in the interface.
- The ranking page does not receive live updates from other devices. Refresh it to see new scores.
- Only multiple-choice questions appear on team screens.
- Tab-switch counts are held in memory and reset when the server restarts.

## Planned improvements

- Login and roles for organizer pages
- Server-side checks for timing and answer locking
- Pages for contests and pageant categories
- Sample data for a quick demo
