import crypto from "crypto";
import type { UserDocument } from "../models/User";
import { sendCodeEmail, type CodePurpose } from "./email";

const CODE_MINUTES = 15;
const MAX_WRONG_CODES = 5;
const SECONDS_BETWEEN_CODES = 60;

// Only a hash of the code is saved, like the password: someone reading the database can't use it.
function hashCode(code: string) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

// True when a code was sent less than a minute ago. The next one has to wait, so nobody can flood an inbox.
export function sentRecently(user: UserDocument) {
  const sentAt = user.emailCode?.sentAt;
  return sentAt != null && Date.now() - sentAt.getTime() < SECONDS_BETWEEN_CODES * 1000;
}

// Makes a new 6-digit code, saves its hash on the user, and emails it. It replaces any older code.
export async function sendNewCode(user: UserDocument, purpose: CodePurpose) {
  // randomInt uses the computer's secure random numbers. Math.random() can be predicted.
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

  user.emailCode = {
    hash: hashCode(code),
    purpose,
    expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
    attempts: 0,
    sentAt: new Date(),
  };
  await user.save();
  await sendCodeEmail(user.email, code, purpose);
}

// Checks a code typed in the app. Gives back the error to show, or null when the code is right.
// Each wrong code counts: after 5, even the right code is refused and a new one is needed.
// Without this limit, someone could try all 1,000,000 codes.
export async function checkCode(user: UserDocument, code: unknown, purpose: CodePurpose) {
  const saved = user.emailCode;

  if (!saved?.hash || saved.purpose !== purpose) {
    return "Ask for a new code";
  }
  if (!saved.expiresAt || saved.expiresAt.getTime() < Date.now()) {
    return "This code has expired. Ask for a new one.";
  }
  if ((saved.attempts ?? 0) >= MAX_WRONG_CODES) {
    return "Too many wrong codes. Ask for a new one.";
  }
  if (typeof code !== "string" || hashCode(code.trim()) !== saved.hash) {
    saved.attempts = (saved.attempts ?? 0) + 1;
    await user.save();
    return "This code is not right";
  }

  return null;
}
