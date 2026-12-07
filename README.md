# StudentOS

StudentOS is a mobile app that gathers a student's life in one place: courses and class times,
tasks, exams and revision, and a monthly budget. It reminds the student of classes, deadlines and
exams with phone notifications.

| Folder    | What it holds                                                                      |
| --------- | ---------------------------------------------------------------------------------- |
| `mobile/` | The app: Expo SDK 58, React Native, TypeScript, Expo Router (screens in `src/app`) |
| `server/` | The API: Node.js, Express 5, Mongoose, MongoDB Atlas, TypeScript                   |
| `design/` | The design mock-ups the screens follow                                             |

## What you need

- Node.js (a current LTS version) and npm
- A MongoDB Atlas database (the free tier is enough)
- A phone with the **Expo Go** app (for SDK 58), on the same Wi-Fi network as the computer
- Optional: an email account that can send through SMTP (Gmail works), for the 6-digit codes

## 1. Start the server

```bash
cd server
npm install
cp .env.example .env
```

Fill in `server/.env`:

| Variable      | What to put                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------- |
| `MONGODB_URI` | The connection string from MongoDB Atlas (Connect → Drivers)                                  |
| `PORT`        | `3000` (the app expects this port)                                                           |
| `JWT_SECRET`  | A random secret of at least 32 characters. Make one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `SMTP_*`      | The email service that sends the codes. Leave `SMTP_HOST` empty while developing (see below) |
| `EMAIL_FROM`  | The sender shown in the emails, for example `"StudentOS <you@example.com>"`                  |

Never commit `server/.env`: it is in `.gitignore`.

```bash
npm run dev
```

The server restarts by itself when a file changes.

### The email codes

New accounts must type a 6-digit code sent to their email before they can sign in, and
"Forgot password?" sends a code too. A code works for 15 minutes, and 5 wrong tries cancel it.

- **While developing**, leave `SMTP_HOST` empty: the server sends nothing and prints each code in
  its terminal, for example `[No email service in .env] Your StudentOS code for ...: 123456`.
- **To send real emails with Gmail**: turn on 2-Step Verification on the Google account, create an
  app password (Google account → Security → 2-Step Verification → App passwords), then set
  `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=` the Gmail address and `SMTP_PASS=` the
  app password. Any other SMTP service (Brevo, Mailtrap...) works the same way.

Accounts created before the email check was added keep working without a code.

## 2. Start the app

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone).

The app finds the server by itself: it uses the computer's address that Expo already knows, with
port 3000. If that doesn't work (another network, a server elsewhere), put the server's address in
`mobile/.env.local`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

## Tests and checks

| Where     | Command            | What it does                                                                 |
| --------- | ------------------ | ---------------------------------------------------------------------------- |
| `server/` | `npm test`         | API tests (Jest + Supertest) on a temporary in-memory MongoDB. The first run downloads MongoDB, which takes a minute |
| `server/` | `npx tsc --noEmit` | Type check                                                                   |
| `mobile/` | `npm test`         | Tests of the schedule and reminder logic (Jest with jest-expo)               |
| `mobile/` | `npx tsc --noEmit` | Type check                                                                   |
| `mobile/` | `npx expo lint`    | Lint                                                                         |

The server tests never use the real database or the real `JWT_SECRET`, and they send no emails.

## Security

**Accounts and passwords**

- Passwords are stored as bcrypt hashes, never as written. They must be 8 to 72 bytes long
  (bcrypt ignores what comes after 72 bytes).
- Signing up needs a 6-digit email code. Codes come from a secure random generator, are stored
  hashed, work for 15 minutes, and are cancelled after 5 wrong tries. A new code can be asked for
  once a minute.
- Signing in answers "Email or password is incorrect" for a wrong email and for a wrong password,
  and takes the same time for both, so it doesn't tell which one was wrong.
- Changing or resetting the password signs out every other phone. Deleting the account also deletes
  the student's courses, tasks, exams and expenses.

**Sessions**

- Sessions use JSON Web Tokens signed with HS256 (the only algorithm accepted), valid 30 days.
  The app keeps the token in the phone's secure storage (`expo-secure-store`).
- Each request checks that the account still exists and that the token is newer than the last
  password change. When it isn't, the app signs out by itself.

**Request protection**

- Sign in allows 10 wrong passwords per address and email every 15 minutes. The other account
  routes allow 50 requests per address every 15 minutes.
- `helmet` adds the usual security headers and hides that the server runs Express.
- Request bodies are limited to 100 KB, and every text field has a maximum length.
- Invalid JSON answers 400 and unknown routes answer 404, as JSON. Unexpected errors answer
  "Something went wrong", without the error's details.
- Every course, task, exam and expense query only reaches the signed-in student's own data.

## Notifications

The reminders are local notifications: the phone plans them itself, with no server, so they work
in Expo Go. They cover:

- 15 minutes before each class, every week
- 08:00 on the day a task is due
- 18:00 the day before an exam

Home plans them again each time it opens. The student can turn them off with "Smart reminders" on
the Profile screen, and signing out cancels them. The bell on Home lists late tasks, today's
classes, tasks due soon, exams this week and the budget once 80% of it is spent.

Expo Go on Android may show a warning about push notifications. The app doesn't use push
notifications, so it can be ignored.

## Before putting the server online

- Serve the API over HTTPS only.
- Set an email service and `NODE_ENV=production`. In production the server never prints codes: if
  the email can't be sent, the app says so and offers to send a new code.
- Behind a proxy or a hosting platform, add `app.set("trust proxy", 1)` in `server/src/app.ts`,
  so the rate limits see each phone's address and not the proxy's.
- In MongoDB Atlas, allow only the server's address under Network Access.
- Use a new `JWT_SECRET` for production. Changing it signs everybody out.

## Known limits

- The app reads today's date when it starts. Left open past midnight, it shows the day before until
  it is restarted.
- iPhones keep at most 64 planned notifications per app, so the app plans the 60 nearest.
