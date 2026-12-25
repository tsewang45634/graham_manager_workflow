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
| `npm test` | Checks the lead rules |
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

## Lead score

Hot is 50 or more, Warm is 21 to 49, Cold is 0 to 20. A booked visit is always Hot. The points are starting values and live in `src/lib/scoring.ts`.

## What is not real yet

- **Data:** saved in the browser only (`src/lib/store.ts`). The public page works in the same browser, not on another person's phone. This needs a database.
- **Login and roles:** none. Do not put real customer details in this version.
- **AI:** the offers and texts are written by hand in `src/lib/offers.ts`.
- **WhatsApp, email and Meta ads:** nothing is sent or posted by itself. The Call and WhatsApp buttons open your own apps for real numbers. Ad costs are sample figures.
- **Nepali text:** a native speaker still has to check it.
