# Morgan

Local company app for users, work, and study.

## Start

```bash
npm install
npm run db:empty       # create empty DB + admin only (first time / prod reset)
npm run db:seed:demo   # reset demo data (keeps admin, loads test users & content)
npm run dev
```

Open http://localhost:3000 on this computer, or http://<this-computer-ip>:3000 from other computers on the same network.

First login: name `admin`, password `admin123`. Change the password in Profile after signing in.

## Allowed IPs

Admin → Allowed IPs. While the list is empty, every computer can sign in. After you add an IP, only those computers can sign in. This server computer (localhost) is always allowed, so the admin cannot be locked out.

## Data

The database file is `prisma/morgan.db`. Copy that file to back up. Uploaded avatars and videos are in the `uploads` folder.
