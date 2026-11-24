import { Router } from "express";
import mongoose from "mongoose";
import { Expense } from "../models/Expense";
import { requireAuth, AuthRequest } from "../middleware/requireAuth";

const router = Router();

// Every route in this file needs a valid token.
router.use(requireAuth);

// A real number bigger than 0 (not text, not NaN, not Infinity).
function isAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

// Text that JavaScript can read as a date.
function isDateText(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(new Date(value).getTime());
}

// 4.567 → 4.57
function toCents(amount: number) {
  return Math.round(amount * 100) / 100;
}

// List the expenses of the signed-in user, newest first.
router.get("/", async (req: AuthRequest, res) => {
  try {
    const expenses = await Expense.find({ userId: req.userId }).sort({ date: -1, createdAt: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: "Could not load expenses" });
  }
});

// Add an expense for the signed-in user.
router.post("/", async (req: AuthRequest, res) => {
  const { amount, category, note, date } = req.body ?? {};

  if (!isAmount(amount)) {
    res.status(400).json({ error: "The amount must be more than 0" });
    return;
  }

  if (!isDateText(date)) {
    res.status(400).json({ error: "Expense date is invalid" });
    return;
  }

  try {
    const expense = await Expense.create({
      userId: req.userId,
      amount: toCents(amount),
      category,
      note,
      date,
    });
    res.status(201).json(expense);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not add expense" });
  }
});

// Delete one expense of the signed-in user.
router.delete("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid expense id" });
    return;
  }

  try {
    const expense = await Expense.findOneAndDelete({ _id: id, userId: req.userId });

    if (!expense) {
      res.status(404).json({ error: "Expense not found" });
      return;
    }

    res.json({ message: "Expense deleted" });
  } catch (error) {
    res.status(500).json({ error: "Could not delete expense" });
  }
});

// Update one expense of the signed-in user (only the fields that are sent).
router.patch("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid expense id" });
    return;
  }

  const { amount, category, note, date } = req.body ?? {};

  if (amount !== undefined && !isAmount(amount)) {
    res.status(400).json({ error: "The amount must be more than 0" });
    return;
  }

  if (date !== undefined && !isDateText(date)) {
    res.status(400).json({ error: "Expense date is invalid" });
    return;
  }

  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { amount: amount === undefined ? undefined : toCents(amount), category, note, date },
      { returnDocument: "after", runValidators: true },
    );

    if (!expense) {
      res.status(404).json({ error: "Expense not found" });
      return;
    }

    res.json(expense);
  } catch (error) {
    if (
      error instanceof mongoose.Error.ValidationError ||
      error instanceof mongoose.Error.CastError
    ) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not update expense" });
  }
});

export default router;
