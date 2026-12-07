import nodemailer from "nodemailer";

// What a code is for: checking the email at sign up, or choosing a new password.
export type CodePurpose = "verify" | "reset";

const MESSAGES: Record<CodePurpose, { subject: string; text: (code: string) => string }> = {
  verify: {
    subject: "Your StudentOS code",
    text: (code) =>
      `Welcome to StudentOS!\n\nYour code is ${code}. Type it in the app to finish creating your account.\nIt works for 15 minutes.`,
  },
  reset: {
    subject: "Choose a new StudentOS password",
    text: (code) =>
      `Your code to choose a new password is ${code}. It works for 15 minutes.\n\nIf you didn't ask for it, ignore this email: your password stays the same.`,
  },
};

// Any SMTP email service works (Gmail, Brevo, Mailtrap...): its settings go in .env.
// The connection is made the first time an email is sent, then reused.
let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    // Port 465 is encrypted from the start. Port 587 starts plain, then switches to encryption (STARTTLS).
    secure: process.env.SMTP_PORT === "465",
    auth: { user: process.env.SMTP_USER ?? "", pass: process.env.SMTP_PASS ?? "" },
  });
  return transport;
}

// During the tests (Jest sets NODE_ENV to "test"), emails are kept here instead of sent,
// so the tests can read the code. The tests empty it after each test.
export const testOutbox: { to: string; code: string; purpose: CodePurpose }[] = [];

// Emails a code to the student.
// Without SMTP_HOST in .env, nothing is sent: the code is printed in the server's terminal instead,
// so sign up still works while developing. A real server (NODE_ENV=production) refuses to do that.
export async function sendCodeEmail(to: string, code: string, purpose: CodePurpose) {
  if (process.env.NODE_ENV === "test") {
    testOutbox.push({ to, code, purpose });
    return;
  }

  const message = MESSAGES[purpose];
  const mailer = getTransport();

  if (!mailer) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP_HOST is missing in .env");
    }
    console.log(`[No email service in .env] ${message.subject} for ${to}: ${code}`);
    return;
  }

  await mailer.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject: message.subject,
    text: message.text(code),
  });
}
