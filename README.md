# Inpolio

![Inpolio — Your business. One place.](images/inpolio-banner-wide.png)

Local-first business OS for small and medium companies.

Inpolio runs entirely on your computer. There is no cloud database and no telemetry. Accounts, passwords and business data stay in this browser. Open it on localhost and keep customers, sales, invoices, inventory and tasks in one place.

```
┌────────────────────────────┐
│          INPOLIO           │
│  Your business. One place. │
└────────────────────────────┘
```

## Features

- Light and dark Business OS interface with grouped navigation
- Dashboard with live revenue, profit, outstanding invoices and alerts
- Customers / CRM with statuses, tags and a sales pipeline
- Orders that update inventory when completed
- Invoices with print/PDF via the browser, duplicate and overdue tracking
- Payments (cash, bank transfer, card, other) — no payment gateways
- Inventory, suppliers, appointments, tasks
- Local WHEN → THEN automations
- Analytics from stored data only
- Offline business assistant (deterministic answers from local records)
- Global search (`Ctrl + K`) and local notifications
- Optional Telegram alerts for new in-app notifications (admin)
- Multiple businesses and local username/password users
- Admin tab for businesses, users, roles and permissions
- Export / import a single business or all businesses as JSON
- Optional labelled demo data

## Requirements

- [Node.js 20](https://nodejs.org/) or later (includes `npm`)
- A modern browser (Firefox, Chrome, Edge, or Safari)
- Git (only if you install from GitHub)

No Docker and no database server. After install the app runs offline. Optional Telegram alerts need internet.

## Installation for public users

### 1. Install Node.js

Download Node.js 20 LTS or newer from https://nodejs.org/ and confirm:

```bash
node -v
npm -v
```

You should see `v20` or higher.

### 2. Get the source

```bash
git clone https://github.com/nadith-real/inpolio.git
cd inpolio
```

If you downloaded a ZIP from GitHub, unzip it and open that folder in a terminal.

### 3. Install dependencies

```bash
npm install
```

### 4. Start Inpolio

**Recommended (production build + local server):**

```bash
npm run build
npx inpolio
```

The CLI prints the local URL and opens your browser when possible:

```
┌────────────────────────────┐
│          INPOLIO           │
│  Your business. One place. │
└────────────────────────────┘

✓ Local server started
→ http://localhost:4173

Press Ctrl+C to stop.
```

**Development mode** (hot reload, no production build):

```bash
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

**Preview an existing build:**

```bash
npm run build
npm run preview
```

### 5. Optional global command

After `npm install` in the project folder:

```bash
npm link
inpolio
```

`inpolio` serves `dist/` when a build exists; otherwise it starts the Vite dev server.

### Environment variables

| Variable | Meaning |
| --- | --- |
| `PORT` | Server port (default `4173`) |
| `HOST` | Bind host printed in the URL (default `localhost`) |
| `INPOLIO_NO_OPEN=1` | Do not open a browser |

Example:

```bash
PORT=8080 INPOLIO_NO_OPEN=1 npx inpolio
```

## First-time usage

1. On first launch, create an **owner** username and password. That account stays on this device only.
2. Open **Settings** and enter your business name, currency (default **LKR**) and tax rate.
3. Optionally load **demo data** to explore the workspace. Demo rows are labelled and can be removed.
4. Add products, then customers, then orders.
5. Completing an order deducts stock.
6. Create an invoice and record payments. Invoice status updates automatically.
7. Use **Admin** to add more businesses, users and roles. Switch business from the header.
8. Admins can optionally enable **Telegram notifications** in Settings (bot token + chat ID). Only alerts created after enable are sent.
9. Use **Dashboard** and **Analytics** for live figures. Nothing is invented.

Passwords are stored as PBKDF2 hashes in `localStorage`. There is no password recovery: if you forget the owner password, export a backup first if you can, then clear site data and set up again.

## Data and storage

Accounts and business records live in this browser's `localStorage` under `inpolio.workspace.v2` (older `inpolio.data.v1` backups are migrated on first load).

- Data stays on the machine and browser you used.
- Changing browsers, devices, or clearing site data will not carry records over.
- Storage is wrapped in `src/lib/storage/` so IndexedDB or a local database can replace it later. Components never call `localStorage` directly.

### Backup and restore

- **Export this business** — Settings → Data
- **Export all businesses** — Settings → Data (admins). Includes users, roles and every workspace
- **Import JSON** — a single-business file replaces the current workspace; a full workspace file is admin-only
- **Clear data** — removes records for the current business, keeps settings
- **Reset** — restores empty defaults for the current business

Invalid JSON, unknown shapes, duplicate IDs and missing fields are normalised or rejected instead of crashing.

Export regularly. Clearing site data in the browser also deletes Inpolio records.

## Telegram notifications

Telegram is optional and admin-only. The bot token and chat ID are stored in this browser with the rest of the workspace.

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy the token.
2. Send a message to the bot, then copy the chat ID.
3. Open **Settings → Telegram notifications**, paste the token and chat ID, and send a test message.

New in-app alerts are forwarded after Telegram is enabled. Existing notifications are not replayed. Failed sends stop until you save the settings again.

The local Vite / preview server proxies `/telegram` to `https://api.telegram.org` so the browser can call the Bot API.

## Updating

```bash
cd inpolio
git pull
npm install
npm run build
npx inpolio
```

Export JSON from Settings before updating if you want an extra backup.

## Troubleshooting

**`node` / `npm` not found**  
Install Node.js 20+ and reopen the terminal.

**`npx inpolio` fails with Vite not installed**  
Run `npm install` in the project root first.

**Port already in use**  
```bash
PORT=4174 npx inpolio
```

**Blank page or old UI**  
Rebuild, then start again:

```bash
npm run build
npx inpolio
```

**Data disappeared**  
Inpolio stores data in the browser, not on the Node server. Use the same browser profile, or restore from a JSON export.

**`Ctrl + K` search does nothing**  
Click inside the app first so the window has keyboard focus.

## Architecture

```
src/
  components/     UI primitives, layout, shared widgets
  pages/          Route screens
  lib/
    storage/      Adapter + repository (localStorage today)
    analytics/    Derived metrics
    automation/   WHEN → THEN engine
    assistant/    AIProvider + local data answers
    export/       Backup/restore
    telegram.ts   Optional Telegram Bot API helper
  hooks/
  types/
cli/              Local `inpolio` command
```

Business rules (inventory deduction, invoice status, customer spend) live in `src/lib/business.ts`, not in React components.

The assistant uses an `AIProvider` interface. The bundled provider answers stock, debt, sales and task questions from stored data. A local model can implement the same interface later. OpenAI, Anthropic and Google APIs are not used.

## License

MIT. See `LICENSE`.

## Contributing

Issues and pull requests are welcome.

- Keep the app local-first. Do not add required cloud services.
- Prefer free/open-source dependencies.
- Do not scatter storage calls in components.
- Preserve accessible forms, labels and keyboard navigation.
- Demo data must stay optional and labelled.
