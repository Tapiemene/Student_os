import type { IconName } from "@/components/Icon";
import { euros, formatDate } from "@/data/helpers";
import type { PaletteName } from "@/theme";
import type { Course, Exam, Task } from "@/types";

// What the phone reminds the student of, and what the Notifications screen lists.
// Like schedule.ts, nothing here draws on the screen or talks to the phone: data in, data out, easy to test.

// The screens a reminder can open.
export type ReminderTarget = "/courses" | "/tasks" | "/exams" | "/budget";

// One notification for the phone: every week on a day and time, or once on a date.
// Weekdays are counted the way expo-notifications counts them: 1 = Sunday, 2 = Monday... 7 = Saturday.
export type Reminder = {
  id: string;
  title: string;
  body: string;
  target: ReminderTarget;
  when: { weekday: number; hour: number; minute: number } | { date: Date };
};

const MINUTES_BEFORE_CLASS = 15;
// iPhones keep at most 64 planned notifications per app.
const MAX_REMINDERS = 60;

// Midnight of the same day.
function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Whole days from one midnight to another (negative when "to" is earlier).
function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86400000);
}

// The phone notifications to plan from now on:
// - every week, 15 minutes before each class of the active courses,
// - at 08:00 on the day a task is due (tasks not done yet),
// - at 18:00 the day before an exam.
// Weekly reminders come first, then the others, soonest first, up to 60.
export function planReminders(courses: Course[], tasks: Task[], exams: Exam[], now: Date): Reminder[] {
  const weekly: Reminder[] = [];
  for (const course of courses) {
    if (course.completed || !course.classStart) continue;

    const [hours, minutes] = course.classStart.split(":").map(Number);
    // In minutes after midnight. A class at 00:10 is reminded at 23:55 the day before.
    let minuteOfDay = hours * 60 + minutes - MINUTES_BEFORE_CLASS;
    let dayShift = 0;
    if (minuteOfDay < 0) {
      minuteOfDay += 24 * 60;
      dayShift = -1;
    }

    for (const day of course.classDays ?? []) {
      weekly.push({
        id: `class-${course._id}-${day}`,
        title: `${course.name} in ${MINUTES_BEFORE_CLASS} minutes`,
        body: [course.classEnd ? `${course.classStart}–${course.classEnd}` : course.classStart, course.room]
          .filter((text) => text)
          .join(" · "),
        target: "/courses",
        // Our days count Sunday as 0, expo-notifications counts it as 1.
        when: {
          weekday: ((day + dayShift + 7) % 7) + 1,
          hour: Math.floor(minuteOfDay / 60),
          minute: minuteOfDay % 60,
        },
      });
    }
  }

  const once: (Reminder & { when: { date: Date } })[] = [];
  for (const task of tasks) {
    if (task.done) continue;
    const due = new Date(task.dueDate);
    const date = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 8, 0);
    if (date <= now) continue;
    once.push({
      id: `task-${task._id}`,
      title: `Due today: ${task.title}`,
      body: [task.courseId?.name ?? "Personal", task.time ? `at ${task.time}` : ""]
        .filter((text) => text)
        .join(" · "),
      target: "/tasks",
      when: { date },
    });
  }

  for (const exam of exams) {
    const day = new Date(exam.date);
    const date = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 18, 0);
    if (date <= now) continue;
    once.push({
      id: `exam-${exam._id}`,
      title: `Exam tomorrow: ${exam.courseId?.name ?? "Deleted course"}`,
      body: `At ${exam.time} · Ready ${exam.ready}%`,
      target: "/exams",
      when: { date },
    });
  }

  once.sort((a, b) => a.when.date.getTime() - b.when.date.getTime());
  return [...weekly, ...once].slice(0, MAX_REMINDERS);
}

// One card of the Notifications screen.
export type HeadsUpItem = {
  id: string;
  title: string;
  text: string;
  // Shown on the right: "14:00", "Late", "Tomorrow", "Thu, Dec 10"...
  time: string;
  palette: PaletteName;
  icon: IconName;
  target: ReminderTarget;
  // True for what matters today, false for the next days.
  today: boolean;
  // When it became worth knowing. Newer than the last visit to the screen means unread.
  since: Date;
};

// What the Notifications screen lists, and what lights up the bell's red dot on Home:
// late tasks, today's classes that aren't over, tasks due today or tomorrow,
// exams in the next 7 days, and the budget once 80% of it is spent.
export function headsUp(
  courses: Course[],
  tasks: Task[],
  exams: Exam[],
  spentThisMonth: number,
  monthlyBudget: number,
  now: Date,
): HeadsUpItem[] {
  const today = startOfDay(now);
  const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const items: HeadsUpItem[] = [];

  const openTasks = tasks.filter((task) => !task.done);

  for (const task of openTasks) {
    const due = new Date(task.dueDate);
    if (daysBetween(now, due) >= 0) continue;
    items.push({
      id: `late-${task._id}`,
      title: `Late: ${task.title}`,
      text: `Was due ${formatDate(due)} · ${task.courseId?.name ?? "Personal"}`,
      time: "Late",
      palette: "orange",
      icon: "checkCircle",
      target: "/tasks",
      today: true,
      since: startOfDay(due),
    });
  }

  for (const exam of exams) {
    const day = new Date(exam.date);
    const daysLeft = daysBetween(now, day);
    if (daysLeft < 0 || daysLeft > 7) continue;
    const name = exam.courseId?.name ?? "Deleted course";
    items.push({
      id: `exam-${exam._id}`,
      title:
        daysLeft === 0
          ? `${name} exam today`
          : daysLeft === 1
            ? `${name} exam tomorrow`
            : `${name} exam in ${daysLeft} days`,
      text:
        exam.topicsTotal > 0
          ? `Ready ${exam.ready}% · ${exam.topicsDone} of ${exam.topicsTotal} topics revised.`
          : `Ready ${exam.ready}%.`,
      time: daysLeft === 0 ? exam.time : formatDate(day),
      palette: exam.courseId?.palette ?? "gray",
      icon: "cal",
      target: "/exams",
      today: daysLeft === 0,
      // A week before the exam.
      since: new Date(day.getFullYear(), day.getMonth(), day.getDate() - 7),
    });
  }

  const classesToday = courses
    .filter(
      (course) =>
        !course.completed &&
        (course.classDays ?? []).includes(now.getDay()) &&
        // Not over yet.
        !(course.classEnd && course.classEnd <= nowTime),
    )
    .sort((a, b) => (a.classStart ?? "").localeCompare(b.classStart ?? ""));
  for (const course of classesToday) {
    items.push({
      id: `class-${course._id}-${today.getTime()}`,
      title: course.classStart ? `${course.name} at ${course.classStart}` : course.name,
      text: ["Class today", course.classEnd ? `until ${course.classEnd}` : "", course.room]
        .filter((text) => text)
        .join(" · "),
      time: course.classStart || "Today",
      palette: course.palette,
      icon: course.icon,
      target: "/courses",
      today: true,
      since: today,
    });
  }

  for (const task of openTasks) {
    const due = new Date(task.dueDate);
    const daysLeft = daysBetween(now, due);
    if (daysLeft !== 0 && daysLeft !== 1) continue;
    items.push({
      id: `task-${task._id}`,
      title: `${daysLeft === 0 ? "Due today" : "Due tomorrow"}: ${task.title}`,
      text: [task.courseId?.name ?? "Personal", task.kind].filter((text) => text).join(" · "),
      time: daysLeft === 0 ? task.time || "Today" : "Tomorrow",
      palette: task.courseId?.palette ?? "gray",
      icon: "checkCircle",
      target: "/tasks",
      today: daysLeft === 0,
      // The day before it's due.
      since: new Date(due.getFullYear(), due.getMonth(), due.getDate() - 1),
    });
  }

  if (monthlyBudget > 0 && spentThisMonth >= monthlyBudget * 0.8) {
    const over = spentThisMonth > monthlyBudget;
    items.push({
      id: `budget-${today.getFullYear()}-${today.getMonth()}`,
      title: over ? "Over budget" : "Budget check",
      text: `You've spent ${euros(spentThisMonth)} of ${euros(monthlyBudget)} this month.`,
      time: "This month",
      palette: over ? "orange" : "green",
      icon: "wallet",
      target: "/budget",
      today: true,
      since: new Date(today.getFullYear(), today.getMonth(), 1),
    });
  }

  return items;
}
