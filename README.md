# Grahak Manager

An AI platform that helps businesses get customers. AI brings in leads, and the system helps turn them into customers. The sample business sells and rents apartments in Nepal.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app while you work on it |
| `npm run build` then `npm start` | Runs the finished version |
| `npm test` | Checks the rules and the database |
| `npm run lint` | Checks the code style |

## Screens

| Page | What it does |
| --- | --- |
| `/` | Dashboard: what to do next, latest activity, next visits, and charts the owner can change, add, move or remove |
| `/setup` | Business details, features and language |
| `/offer` | Three offers and the ideal customer |
| `/marketing` | Landing page, Meta ad and reel, each approved by the owner |
| `/buyer` | Try the buyer's side and watch the score change |
| `/p/[business]` | The public page. `?src=facebook` records where the lead came from |
| `/leads` | Who to call first, with Call, WhatsApp and Book visit buttons, and a download for Excel |
| `/pipeline` | Drag leads from New to Won or Lost |
| `/visits` | Booked visits and missed visits |
| `/follow-ups` | Instant reply and automatic messages |
| `/reports` | Lead sources, cost per visit, results |

## Light and dark

The sun and moon switch changes the look, and the browser remembers it. Until someone presses it, the app follows the computer or phone. All colours are at the top of `src/app/globals.css`, with the light value first and the dark value second.

## Add a person by hand

"Add a person" in the menu is for people who call or walk in. A number that is already in the list is opened, not added twice.

## Accounts and data

People make an account with an email and a password. Each account sees only its own businesses.

On your own computer the database is the folder `.data`. Git ignores it, because it holds real names and numbers. To keep a copy, stop the app and copy that folder. If you delete it, all accounts and people are gone.

- Tables: `src/server/migrations.ts`. Every row has its business, and database rules hide all other businesses.
- Login: `src/server/auth.ts`, made with [Better Auth](https://better-auth.com).
- Saving: `src/lib/store.ts` in the browser and `src/server/businesses.ts` on the server. If two people change the same thing, the first one stays and the second one is told.

## Put it online

### On Vercel

1. In Vercel, open the project, then **Storage**. Add **Neon** and connect it to this project. Leave the connection name empty.
2. Open **Deployments** and redeploy the newest one.

That is all. Neon sets `DATABASE_URL`, Vercel gives the web address, and the app makes its own login secret and keeps it in the database.

### On another server

The same code works with any normal Postgres database. Set these on the server:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | The address of the database. Its user must be allowed to create a role |
| `BETTER_AUTH_SECRET` | Optional. A long random text. Without it, the app makes one and keeps it in the database |
| `BETTER_AUTH_URL` | The web address of the app |

The tables are made by themselves at the first start.

## Words in the app

The screens use simple English. A lead is called a "person", won is "Said yes" and lost is "Said no". The code keeps the usual names. Each page has a short help box, and its text is in `src/lib/guide.ts`.

## Lead score

Hot is 50 or more, Warm is 21 to 49, Cold is 0 to 20. A booked visit is always Hot. The points are starting values and live in `src/lib/scoring.ts`.

## What is not real yet

- **Online:** the app runs on one computer until it is put online. See "Put it online".
- **Team:** each business has one owner. Other people cannot join it yet.
- **Email:** none. On your computer the link for a new password shows in the Terminal. Online a forgotten password cannot be changed yet, and nobody checks that an email is real.
- **AI:** the offers and texts are written by hand in `src/lib/offers.ts`.
- **WhatsApp, email and Meta ads:** nothing is sent or posted by itself. The Call and WhatsApp buttons open your own apps for real numbers. Ad costs are sample figures.
- **Nepali text:** a native speaker still has to check it.
