import { Router } from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/User";
import jwt from "jsonwebtoken";
import { requireAuth, AuthRequest } from "../middleware/requireAuth";

const router = Router();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET is missing in .env");
}


router.post("/signup", async (req, res) => {
  const { name, email, password, university, program, year, monthlyBudget } = req.body ?? {};

  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Name, email and password are required" });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  try {
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      res.status(409).json({ error: "This email is already used" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash, university, program, year, monthlyBudget });

    res.status(201).json({ id: user._id, name: user.name, email: user.email });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Signup failed" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !passwordOk) {
      res.status(401).json({ error: "Email or password is incorrect" });
      return;
    }

    const token = jwt.sign({ userId: user._id.toString() }, jwtSecret, { expiresIn: "30d" });

    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.userId).select("-passwordHash");
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Could not load profile" });
  }
});

// Change the signed-in user's profile (Profile screen) or monthly budget (Budget screen).
// Only the fields that are sent are checked and changed: Mongoose skips the ones that are undefined.
router.patch("/me", requireAuth, async (req: AuthRequest, res) => {
  const { name, university, program, year, monthlyBudget } = req.body ?? {};

  if (name !== undefined && (typeof name !== "string" || name.trim() === "")) {
    res.status(400).json({ error: "Your name cannot be empty" });
    return;
  }

  if (year !== undefined && (!Number.isInteger(year) || year < 1 || year > 8)) {
    res.status(400).json({ error: "The year must be a whole number from 1 to 8" });
    return;
  }

  if (
    monthlyBudget !== undefined &&
    (typeof monthlyBudget !== "number" || !Number.isFinite(monthlyBudget) || monthlyBudget < 0)
  ) {
    res.status(400).json({ error: "The monthly budget must be 0 or more" });
    return;
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        name,
        university,
        program,
        year,
        // Rounded to cents only when it was sent. Math.round(undefined * 100) would give NaN.
        monthlyBudget:
          monthlyBudget === undefined ? undefined : Math.round(monthlyBudget * 100) / 100,
      },
      { returnDocument: "after", runValidators: true },
    ).select("-passwordHash");

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(user);
  } catch (error) {
    if (
      error instanceof mongoose.Error.ValidationError ||
      error instanceof mongoose.Error.CastError
    ) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not update profile" });
  }
});

export default router;
