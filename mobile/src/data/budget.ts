import type { IconName } from "@/components/Icon";
import type { PaletteName } from "@/theme";
import type { Expense } from "@/types";

// The expense categories. The server accepts the same ids (StudHelp/server/src/models/Expense.ts).
export type CategoryId = "rent" | "transport" | "food" | "fun" | "school" | "other";

export const CATEGORIES: {
  id: CategoryId;
  name: string;
  palette: PaletteName;
  icon: IconName;
}[] = [
  { id: "rent", name: "Rent", palette: "indigo", icon: "home" },
  { id: "transport", name: "Transport", palette: "blue", icon: "bus" },
  { id: "food", name: "Food", palette: "green", icon: "fork" },
  { id: "fun", name: "Entertainment", palette: "orange", icon: "ticket" },
  { id: "school", name: "School", palette: "lilac", icon: "book" },
  { id: "other", name: "Other", palette: "gray", icon: "wallet" },
];

// The category with this id ("Other" if the id is unknown).
export function findCategory(id: string) {
  return (
    CATEGORIES.find((category) => category.id === id) ??
    CATEGORIES[CATEGORIES.length - 1]
  );
}

// The expenses dated in one month (month: 0 = January, like getMonth()).
export function expensesInMonth(expenses: Expense[], year: number, month: number) {
  return expenses.filter((expense) => {
    const date = new Date(expense.date);
    return date.getFullYear() === year && date.getMonth() === month;
  });
}

// The sum of the amounts, rounded to the cent.
// Adding decimals in JavaScript can give 42.699999999 instead of 42.7.
export function totalOf(expenses: Expense[]) {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  return Math.round(total * 100) / 100;
}
