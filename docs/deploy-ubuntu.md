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

If you see `prisma: Permission denied` during `npm install`, the `node_modules` folder was copied or has bad file permissions. Fix:

```bash
cd ~/Desktop/Morgan
rm -rf node_modules
npm install
```

This project runs Prisma and Next via `node scripts/run-cli.mjs` so builds work even when `node_modules/.bin/*` is not executable (common after copying the folder from Windows).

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
cp .env.example .env   # or let `npm run db:empty` create it — set SESSION_SECRET either way
npm install
npm run db:generate
npm run db:empty       # first deploy: wipe DB files + schema + admin only (no demo data)
npm run build
npm run start
```

Use a process manager (systemd, pm2) and reverse proxy (nginx) in front of the app port.

### Do not use the dev database on production

The app does **not** switch databases between `npm run dev` and `npm run start`. It always uses `DATABASE_URL` in `.env` (default: SQLite file `prisma/morgan.db`).

You will see **dev/demo data** in production if:

- You copied the whole project folder from your PC **including** `prisma/morgan.db` and/or `uploads/`, or
- You ran `npm run db:seed:demo` on the server.

**Start production with a clean database** (stop the app first, then **git pull** so you have `db:empty`):

```bash
cd ~/Desktop/Morgan
git pull
rm -rf uploads/*       # optional — dev avatars/videos
npm run db:empty         # removes prisma/morgan.db AND any stray morgan.db in project root
npm run build
npm run start
```

You should see: `Empty database ready: admin / admin123 only`. If you still see alex/david/demo work, the server is using an old copy of the code — run `git log -1` and confirm you pulled the latest commit.

Log in as `admin` / `admin123`, change the password, then create your real members in **Users**. Use `npm run db:seed:demo` only on a **local** machine for testing.

For a dedicated prod DB path, set an absolute URL in `.env`, for example:

`DATABASE_URL="file:/home/superdev/Desktop/Morgan/prisma/morgan.db"`

## Requirements

- Node.js 20+ (LTS)
- `npm install` must be allowed to download optional dependencies (default)
