# Venture Signal

Venture Signal is a local startup research and engineering opportunity workspace. The React and Vite interface lives in `frontend/`, the TypeScript API in `backend/`, and research workers in `agents/`. Workbook export uses ExcelJS. There is no API key requirement.

## Run locally

Install Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open [Venture Signal](http://127.0.0.1:5173/). Vite proxies `/api` to the TypeScript server on port 4317. Use Ctrl+C to stop both services. The API starts a scan on launch and checks for updates every two minutes.

## Project layout

```text
frontend/
  index.html          Vite HTML entry
  vite.config.tsx     Frontend port and API proxy
  src/
    main.tsx          React entry
    App.tsx           Workspace state and navigation
    views/            Startup directory, application tracker, and referrals
    components/       Shared UI and record dialogs
    lib/              API client, record helpers, and display formatting
    styles.css        Workspace styles
backend/src/
  server.tsx           HTTP routes and scan scheduling
  storage.tsx          Local JSON persistence
  validation.tsx       Record validation
  export.tsx           Excel workbook generation
agents/
  src/                Funding, opportunities, and leadership research
  data/               Seed records and classification rules
scripts/dev.tsx       Starts the API and frontend together
local/                Runtime data, ignored by Git
```

The API and research workers use `.ts` and run through `tsx`. All project TypeScript files use the .tsx extension, including the API, research workers, and tooling. The active stack does not require Python.

## Research workers

- **Funding researcher** checks Inc42, Entrackr and Indian Startup News RSS, and targeted Google News RSS searches for six startup publications. It extracts recent round announcements, filters investment-fund, non-tech consumer, regulatory and unrelated headlines, and groups close duplicates by company. The database uses a 90-day cutoff and prioritizes newer coverage.
- **Engineering opportunity researcher** classifies the company’s core business and looks for software-role, engineering-team growth and internship evidence. A technology-led company can appear as **Software potential** even without a current job listing. This is a reason to research the company, not a claim that it has a vacancy. Internship status stays **Not Verified** unless a relevant recruiting or workforce source is found.
- **Leadership researcher** matches active Y Combinator company pages and their public founder, LinkedIn, X and job-posting information when an exact company match is available. It also retains the curated source links in the initial records. Unknown people or profiles remain absent. Social activity ranking is not inferred from follower counts.

These are local, rule-based research workers, not generative AI models. They run without a credential. Their findings are limited by source coverage and the quality of public pages.

## Use the workspace

- **Startup directory** shows recent relevant technology companies and distinguishes documented openings from software potential. Open a company to view funding sources, available leadership profiles, job evidence and notes.
- **Referral contacts** lists identified people with their direct public profile links. A profile does not imply that the person will provide a referral.
- **Application tracker** preserves application status and research edits across reloads.
- **Excel** downloads the 13-column Startups sheet, with supporting People and Evidence sheets.
- The dark theme uses black, deep red and bright red. The Light mode button switches themes. The choice persists in the browser.

## Storage and limits

The TypeScript service writes the database to `local/records.json` and its raw funding inbox to `local/funding-inbox.json`. Browser refresh reloads the saved data. Automatic scans preserve user application status and notes.

Public RSS feeds are incomplete and can publish late, so the database is not exhaustive. The date is a publisher article date, which can differ from the funding announcement date. Profiles can be stale, and no recent activity ranking is assigned without dated evidence. Check the source links before outreach.

## Verify

- Run the TypeScript compiler checks with npm run typecheck.
- `npm run format` applies Prettier to the active source and configuration.
- `npm run format:check` checks formatting without editing files.
- `npm run build` builds the React interface into `frontend/dist/`.
- With `npm run dev` running, check `/api/records` for saved data, `/api/discover` for scan status, and `/api/export` for the workbook. For failed lookups, check the development terminal and the source status in the app.
