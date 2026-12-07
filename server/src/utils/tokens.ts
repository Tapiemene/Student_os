import jwt from "jsonwebtoken";

// The secret that signs the tokens, from .env.
// A short secret can be found by trying many values, so it must be at least 32 characters long.
const secret = process.env.JWT_SECRET;
if (!secret) {
  throw new Error("JWT_SECRET is missing in .env");
}
if (secret.length < 32) {
  throw new Error("JWT_SECRET in .env must be at least 32 characters long");
}
const jwtSecret: string = secret;

// What a token holds. "iat" (issued at) is added by jsonwebtoken: when the token was made, in seconds.
export type TokenPayload = { userId: string; iat: number };

// A token that proves who the user is, for 30 days.
export function makeToken(userId: string) {
  return jwt.sign({ userId }, jwtSecret, { expiresIn: "30d" });
}

// Gives back what the token holds. Throws if the token is fake, changed or expired.
export function readToken(token: string) {
  return jwt.verify(token, jwtSecret, { algorithms: ["HS256"] }) as TokenPayload;
}
