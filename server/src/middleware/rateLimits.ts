import { ipKeyGenerator, rateLimit } from "express-rate-limit";

// Too many requests from the same place are refused for a while, with 429 "Too Many Requests".
// This stops anyone from trying passwords or codes one after the other.
// The counts are kept in the server's memory, so they start again when the server restarts.

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// 10 wrong passwords in 15 minutes, for one email from one network. Right passwords don't count.
// ipKeyGenerator groups the addresses of one IPv6 network, which a single person often has.
export const loginLimit = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip ?? "")}|${String(req.body?.email ?? "").toLowerCase().trim()}`,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many wrong passwords. Wait 15 minutes and try again." },
});

// Sign up, codes and new passwords: 50 requests in 15 minutes from one network.
export const accountLimit = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 50,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Wait 15 minutes and try again." },
});
