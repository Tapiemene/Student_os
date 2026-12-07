import { Router } from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Course } from "../models/Course";
import { Exam } from "../models/Exam";
import { Expense } from "../models/Expense";
import { Task } from "../models/Task";
import { User, UserDocument } from "../models/User";
import { requireAuth, AuthRequest } from "../middleware/requireAuth";
import { accountLimit, loginLimit } from "../middleware/rateLimits";
import { checkCode, sendNewCode, sentRecently } from "../utils/emailCodes";
import { makeToken } from "../utils/tokens";

const router = Router();

// Something like name@school.edu: no spaces, one @, and a dot after it.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Used when nobody has this email, so a wrong login takes the same time either way.
// Without it, a quick "wrong" answer would tell that the email has no account.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

// The error to show for a password that can't be used, or null when it's fine.
// bcrypt only reads the first 72 bytes: a longer password would be cut without a word.
function passwordProblem(password: unknown) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (Buffer.byteLength(password) > 72) {
    return "Password must be at most 72 characters";
  }
  return null;
}

// Emails are saved in small letters, without spaces around them.
function cleanEmail(email: unknown) {
  return typeof email === "string" ? email.toLowerCase().trim() : "";
}

// What the app gets when the student is signed in: a token, and who it belongs to.
function signedIn(user: UserDocument) {
  return {
    token: makeToken(user._id.toString()),
    user: { id: user._id, name: user.name, email: user.email },
  };
}

// Create an account. It can't be used until the code emailed now is typed in the app (/verify-email).
router.post("/signup", accountLimit, async (req, res) => {
  const { name, email, password, university, program, year, monthlyBudget } = req.body ?? {};

  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Name, email and password are required" });
    return;
  }

  if (name.trim() === "") {
    res.status(400).json({ error: "Enter your name" });
    return;
  }

  if (!EMAIL.test(email.trim())) {
    res.status(400).json({ error: "Enter a valid email address" });
    return;
  }

  const problem = passwordProblem(password);
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }

  try {
    const existingUser = await User.findOne({ email: cleanEmail(email) });
    if (existingUser) {
      res.status(409).json({ error: "This email is already used" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      emailVerified: false,
      university,
      program,
      year,
      monthlyBudget,
    });

    // If the email can't be sent, the account is still made: the app offers to send a new code.
    let emailSent = true;
    try {
      await sendNewCode(user, "verify");
    } catch (error) {
      console.error("Could not send the sign up code:", error);
      emailSent = false;
    }

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      needsVerification: true,
      emailSent,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Signup failed" });
  }
});

// Check the code emailed at sign up. The right code signs the student in.
router.post("/verify-email", accountLimit, async (req, res) => {
  const { email, code } = req.body ?? {};

  try {
    const user = await User.findOne({ email: cleanEmail(email) });
    if (!user) {
      res.status(400).json({ error: "Ask for a new code" });
      return;
    }
    if (user.emailVerified !== false) {
      res.status(400).json({ error: "This email is already checked. You can sign in." });
      return;
    }

    const problem = await checkCode(user, code, "verify");
    if (problem) {
      res.status(400).json({ error: problem });
      return;
    }

    user.emailVerified = true;
    user.emailCode = undefined;
    await user.save();
    res.json(signedIn(user));
  } catch (error) {
    res.status(500).json({ error: "Could not check the code" });
  }
});

// Send a new sign up code.
// The answer is the same whether the email has an account or not, so it can't be used to find accounts.
router.post("/resend-code", accountLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: cleanEmail(req.body?.email) });
    if (user && user.emailVerified === false) {
      if (sentRecently(user)) {
        res.status(429).json({ error: "Wait a minute before asking for a new code" });
        return;
      }
      await sendNewCode(user, "verify");
    }
    res.json({ message: "If this email is waiting for a code, a new one is on its way" });
  } catch (error) {
    res.status(500).json({ error: "Could not send a new code" });
  }
});

// "Forgot password?": email a code to choose a new password. Same answer whether the account exists or not.
router.post("/forgot-password", accountLimit, async (req, res) => {
  const email = cleanEmail(req.body?.email);

  if (!EMAIL.test(email)) {
    res.status(400).json({ error: "Enter a valid email address" });
    return;
  }

  try {
    const user = await User.findOne({ email });
    if (user) {
      if (sentRecently(user)) {
        res.status(429).json({ error: "Wait a minute before asking for a new code" });
        return;
      }
      await sendNewCode(user, "reset");
    }
    res.json({ message: "If this email has an account, a code is on its way" });
  } catch (error) {
    res.status(500).json({ error: "Could not send the code" });
  }
});

// Choose a new password with the code from /forgot-password. It signs the student in,
// and signs out every phone that was using the old password.
router.post("/reset-password", accountLimit, async (req, res) => {
  const { email, code, password } = req.body ?? {};

  const problem = passwordProblem(password);
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }

  try {
    const user = await User.findOne({ email: cleanEmail(email) });
    if (!user) {
      res.status(400).json({ error: "Ask for a new code" });
      return;
    }

    const codeProblem = await checkCode(user, code, "reset");
    if (codeProblem) {
      res.status(400).json({ error: codeProblem });
      return;
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.passwordChangedAt = new Date();
    // The code reached this inbox, so the email is checked too.
    user.emailVerified = true;
    user.emailCode = undefined;
    await user.save();
    res.json(signedIn(user));
  } catch (error) {
    res.status(500).json({ error: "Could not change the password" });
  }
});

router.post("/login", loginLimit, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  try {
    const user = await User.findOne({ email: cleanEmail(email) });
    const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !passwordOk) {
      res.status(401).json({ error: "Email or password is incorrect" });
      return;
    }

    // Only said after the right password, so it doesn't tell strangers which accounts exist.
    if (user.emailVerified === false) {
      res.status(403).json({
        error: "Check your email first: type the code we sent you.",
        needsVerification: true,
      });
      return;
    }

    res.json(signedIn(user));
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    // The model leaves the password hash and the email code out of the answer.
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
    );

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

// Change the password (Account & privacy screen). The current password is asked again,
// in case someone else picked up the unlocked phone.
// The other phones are signed out; this one gets a new token.
// A wrong current password answers 400, not 401: 401 means "signed out" to the app.
router.patch("/me/password", requireAuth, async (req: AuthRequest, res) => {
  const { currentPassword, newPassword } = req.body ?? {};

  if (typeof currentPassword !== "string" || currentPassword === "") {
    res.status(400).json({ error: "Enter your current password" });
    return;
  }

  const problem = passwordProblem(newPassword);
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      res.status(400).json({ error: "Your current password is not right" });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordChangedAt = new Date();
    await user.save();
    res.json(signedIn(user));
  } catch (error) {
    res.status(500).json({ error: "Could not change the password" });
  }
});

// Delete the account and everything in it: courses, exams, tasks and expenses. It can't be undone,
// so the password is asked again.
router.delete("/me", requireAuth, async (req: AuthRequest, res) => {
  const { password } = req.body ?? {};

  if (typeof password !== "string" || password === "") {
    res.status(400).json({ error: "Enter your password" });
    return;
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      res.status(400).json({ error: "Your password is not right" });
      return;
    }

    await Promise.all([
      Course.deleteMany({ userId: user._id }),
      Exam.deleteMany({ userId: user._id }),
      Task.deleteMany({ userId: user._id }),
      Expense.deleteMany({ userId: user._id }),
    ]);
    await user.deleteOne();
    res.json({ message: "Account deleted" });
  } catch (error) {
    res.status(500).json({ error: "Could not delete the account" });
  }
});

export default router;
