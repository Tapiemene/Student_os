import { Request, Response, NextFunction } from "express";
import { User } from "../models/User";
import { readToken, TokenPayload } from "../utils/tokens";

export interface AuthRequest extends Request {
  userId?: string;
}

// Lets the request through only with a valid token of an account that still exists.
// A token made before the last password change is refused: changing the password signs out the other phones.
export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing token" });
    return;
  }

  let payload: TokenPayload;
  try {
    payload = readToken(header.slice(7));
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  try {
    const user = await User.findById(payload.userId).select("passwordChangedAt");
    // Both in seconds, like "iat".
    const changedAt = user?.passwordChangedAt ? Math.floor(user.passwordChangedAt.getTime() / 1000) : 0;

    if (!user || payload.iat < changedAt) {
      res.status(401).json({ error: "Your session has ended. Sign in again." });
      return;
    }

    req.userId = payload.userId;
    next();
  } catch {
    res.status(500).json({ error: "Could not check your session" });
  }
};
