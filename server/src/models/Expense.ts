import { model, Schema } from "mongoose";

// The categories the app shows. Keep this list the same as mobile/src/data/budget.ts.
export const EXPENSE_CATEGORIES = ["rent", "transport", "food", "fun", "school", "other"];

const expenseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    // In euros, rounded to the cent by the routes.
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: "other" },
    note: { type: String, trim: true, default: "", maxlength: [200, "The note can be 200 characters at most"] },
    // The day of the expense, at midnight.
    date: { type: Date, required: true },
  },
  { timestamps: true },
);

export const Expense = model("Expense", expenseSchema);
