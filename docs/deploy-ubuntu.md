# Deploy on Ubuntu (VM or server)

## Fix: `Cannot find module '../lightningcss.linux-x64-gnu.node'`

This almost always means **`node_modules` was copied from Windows/macOS** or install skipped optional native packages. Native modules must be built **on Linux**.

From the project directory (`~/Desktop/Morgan`):

```bash
cd ~/Desktop/Morgan
rm -rf node_modules .next
npm install
npm run db:generate
npm run setup   # first time: database + seed
npm run dev
```

Do **not** copy `node_modules` from another machine. Clone or copy the source, then run `npm install` on the VM.

If it still fails:

```bash
npm install lightningcss-linux-x64-gnu@1.32.0 --save-optional
rm -rf .next
npm run dev
```

## Fix: multiple lockfiles / wrong workspace root

If you see a warning about `/home/.../Desktop/package-lock.json`, either:

- Remove an accidental `package-lock.json` in `~/Desktop` (keep only `Morgan/package-lock.json`), or
- Always run commands inside `~/Desktop/Morgan`.

`next.config.mjs` sets `outputFileTracingRoot` to this repo to reduce that warning.

## Production (recommended on a VM)

```bash
cd ~/Desktop/Morgan
cp .env.example .env   # set SESSION_SECRET to a long random string
npm install
npm run db:generate
npm run setup          # db push + admin user only (no demo members/tasks)
npm run build
npm run start
```

Use a process manager (systemd, pm2) and reverse proxy (nginx) in front of the app port.

### Do not use the dev database on production

The app does **not** switch databases between `npm run dev` and `npm run start`. It always uses `DATABASE_URL` in `.env` (default: SQLite file `prisma/morgan.db`).

You will see **dev/demo data** in production if:

- You copied the whole project folder from your PC **including** `prisma/morgan.db` and/or `uploads/`, or
- You ran `npm run db:seed:demo` on the server.

**Start production with a clean database** (stop the app first):

```bash
cd ~/Desktop/Morgan
rm -f prisma/morgan.db prisma/morgan.db-journal
# optional: remove dev-uploaded files
rm -rf uploads/*
npm run setup
npm run build
npm run start
```

Log in as `admin` / `admin123`, change the password, then create your real members in **Users**. Use `npm run db:seed:demo` only on a **local** machine for testing.

For a dedicated prod DB path, set an absolute URL in `.env`, for example:

`DATABASE_URL="file:/home/superdev/Desktop/Morgan/prisma/morgan.db"`

## Requirements

- Node.js 20+ (LTS)
- `npm install` must be allowed to download optional dependencies (default)
