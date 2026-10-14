<div align="center">

<img src="public/pda-logo.jpg" alt="PDA Berlin" width="110" />

# PDA Berlin Guestlist

**Together at the door.**

Guestlist and door management for Public Display of Affection events in Berlin.  
Find guests, check in each person, and keep the team connected throughout the night.

**[Open the staff app](https://pda-berlin-guestlist.vercel.app)** · **[Try the sample door flow](https://pda-berlin-guestlist.vercel.app/preview-door)**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)

</div>

## See it in action

The [sample preview](https://pda-berlin-guestlist.vercel.app/preview-door) uses fictional guests and keeps its door actions in browser memory. Try searching, checking in a guest or a +1, opening notes, and changing staff roles or colours. It does not update the live event.

<div align="center">
<img src="docs/door-preview.jpg" alt="PDA sample door interface in Pink Daylight: occupancy counter, guest group filters and individual check-in cards" width="440" />
</div>

*Screenshot of the running sample preview in the Pink Daylight theme.*

## What you can do

- **Find guests quickly:** search names and filter by guest group.
- **Check in people individually:** the main guest and every +1 have their own record.
- **Coordinate door decisions:** record staff checks, notes, refusals, reversals and undo actions with staff attribution.
- **Track occupancy:** use in/out counters and review counter history; admins can set event capacity.
- **Bring in guestlists:** import XLSX, CSV, TSV, DOCX, PDF or TXT files. Update matching entries while preserving check-ins, or replace the list as an admin.
- **Manage restricted-entry records:** keep notes and photos, with archive, restore and deletion controls for authorised roles.
- **Work in your role:** Admin, Manager, Downstairs (Queue), Picker, Awareness, Club Manager and Kasse.
- **Choose your colours:** After Dark, Pink Basement, Violet Velvet or Pink Daylight.

The staff app requires a PIN-based session. The live door interface refreshes shared state every five seconds and saves changes through authenticated API routes.

## Architecture

```mermaid
flowchart LR
    Browser["Staff browser"] --> App["Next.js · React · Vercel"]
    App --> API["Next.js API routes"]
    API --> DB[("Neon PostgreSQL")]
    Preview["Sample preview"] --> Memory["Browser memory · sample guests"]
```

| Component | Technology |
| --- | --- |
| Interface | Next.js 16, React 19, TypeScript, Lucide icons |
| API | Next.js route handlers |
| Live storage | Neon PostgreSQL via @neondatabase/serverless |
| File imports | ExcelJS, Mammoth, PDF.js and text parsers |
| Hosting | Vercel |

The active application uses `db/runtime.ts` for PostgreSQL storage and initialisation. The repository also contains Cloudflare D1 / SQLite scaffolding; its Drizzle configuration is not the migration path for the active PostgreSQL runtime.

## Run locally

Requires **Node.js 22.13 or newer** and npm.

```bash
git clone https://github.com/jmrocharamos/pda-berlin-guestlist.git
cd pda-berlin-guestlist
npm ci
npm run dev
```

Open [localhost:3000/preview-door](http://localhost:3000/preview-door) to explore the sample interface without a database.

For the full staff app, create `.env.local` with a connection string for a **separate development Neon PostgreSQL database**:

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

The runtime creates its required tables when a database-backed endpoint is first used. Open [localhost:3000](http://localhost:3000) and follow the initial staff PIN setup. Session cookies use `Secure`; use HTTPS when testing the authenticated flow if your browser does not accept those cookies on localhost.

## Checks

```bash
npm run lint
npm run build
node --experimental-strip-types --test tests/*.test.ts
```

The build also invokes `tests/door-storage.mjs`. Its database integration checks are opt-in through `PDA_VERIFY_STORAGE=1` and require `DATABASE_URL`; use a development database.

---

Built by [José Miguel Ramos](https://github.com/jmrocharamos) for PDA Berlin.

