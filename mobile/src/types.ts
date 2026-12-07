import type { IconName } from "@/components/Icon";
import type { CategoryId } from "@/data/budget";
import type { PaletteName } from "@/theme";

// The shapes of the data the server sends back (dates arrive as text).

// How much a course matters, set on the Academic preferences screen.
export type CoursePriority = "High" | "Normal" | "Low";

// One course, as GET /api/courses returns it.
// Courses added before class times existed may not have the class fields or the priority.
export type Course = {
  _id: string;
  name: string;
  code?: string;
  term?: string;
  description?: string;
  palette: PaletteName;
  icon: IconName;
  progress: number;
  completed: boolean;
  createdAt: string;
  // Days counted like Date.getDay(): 0 = Sunday, 1 = Monday... 6 = Saturday.
  classDays?: number[];
  // "08:00", or "" when there is no time.
  classStart?: string;
  classEnd?: string;
  room?: string;
  priority?: CoursePriority;
};
// One exam, as GET /api/exams returns it.
// populate fills courseId with the course's name and color (null if the course was deleted).
export type Exam = {
  _id: string;
  courseId: { _id: string; name: string; palette: PaletteName } | null;
  date: string;
  time: string;
  ready: number;
  topicsDone: number;
  topicsTotal: number;
};
// One task, as GET /api/tasks returns it.
// populate fills courseId with the course's name and color (null for a personal task).
export type Task = {
  _id: string;
  title: string;
  courseId: { _id: string; name: string; palette: PaletteName } | null;
  kind?: string;
  dueDate: string;
  time?: string;
  priority: "None" | "Medium" | "High";
  done: boolean;
  // When it was marked done (null or missing while it isn't, and for tasks done before this existed).
  doneAt?: string | null;
  updatedAt: string;
};
// One expense, as GET /api/expenses returns it.
export type Expense = {
  _id: string;
  amount: number;
  category: CategoryId;
  note: string;
  date: string;
};
// The signed-in user, as GET /api/auth/me returns it (never the password hash).
export type Profile = {
  _id: string;
  name: string;
  email: string;
  university?: string;
  program?: string;
  year?: number;
  monthlyBudget: number;
};
