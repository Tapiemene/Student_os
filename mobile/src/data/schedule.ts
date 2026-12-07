import type { IconName } from "@/components/Icon";
import type { QuickAddTarget } from "@/components/QuickAdd";
import { isSameDay } from "@/data/helpers";
import type { PaletteName } from "@/theme";
import type { Course, Exam, Task } from "@/types";

// Class times, and what Home shows for today.
// Nothing here draws on the screen: these functions only take data and give data back,
// which makes them easy to test.

// The days a class can meet, Monday first, in the order the course form shows them.
// "day" is counted like Date.getDay(): 0 = Sunday, 1 = Monday... 6 = Saturday.
export const WEEK_DAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

// "Mon, Wed · 08:00–10:00 · B204", or "" when the course has no class days.
export function classTimesText(course: Course) {
  const days = course.classDays ?? [];
  if (days.length === 0) return "";

  const dayNames = WEEK_DAYS.filter((weekDay) => days.includes(weekDay.day))
    .map((weekDay) => weekDay.label)
    .join(", ");
  const times =
    course.classStart && course.classEnd
      ? `${course.classStart}–${course.classEnd}`
      : (course.classStart ?? "");

  return [dayNames, times, course.room].filter((text) => text).join(" · ");
}

// One line of Home's list for today.
export type TodayItem = {
  key: string;
  // "08:00", or "" for a task without a time.
  time: string;
  title: string;
  meta: string;
  palette: PaletteName;
  icon: IconName;
  // True when the item belongs to a course with High priority.
  priority: boolean;
  // True for a class that has already ended.
  over: boolean;
  // The form to open when the line is tapped.
  target: QuickAddTarget;
};

// Earliest first. Items without a time go to the end.
// Times like "08:00" and "14:30" compare correctly as text.
export function byTime(a: TodayItem, b: TodayItem) {
  if (a.time === b.time) return 0;
  if (a.time === "") return 1;
  if (b.time === "") return -1;
  return a.time < b.time ? -1 : 1;
}

// Everything planned on the day of "now", sorted by time:
// - the classes of the active courses that meet that day,
// - the tasks due that day that aren't done yet,
// - the exams on that day.
// "now" also tells which classes are already over.
export function todayItems(
  courses: Course[],
  tasks: Task[],
  exams: Exam[],
  now: Date,
): TodayItem[] {
  const nowTime = `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`;

  // Tasks and exams only know their course's id, so the priority is looked up in the courses.
  const isHighPriority = (courseId?: string) =>
    courses.some(
      (course) => course._id === courseId && course.priority === "High",
    );

  const classes = courses
    .filter(
      (course) =>
        !course.completed && (course.classDays ?? []).includes(now.getDay()),
    )
    .map(
      (course): TodayItem => ({
        key: `class-${course._id}`,
        time: course.classStart ?? "",
        title: course.name,
        meta: [
          "Class",
          course.classEnd ? `until ${course.classEnd}` : "",
          course.room,
        ]
          .filter((text) => text)
          .join(" · "),
        palette: course.palette,
        icon: course.icon,
        priority: course.priority === "High",
        over: course.classEnd ? course.classEnd <= nowTime : false,
        target: { sheet: "course", course },
      }),
    );

  const dueTasks = tasks
    .filter((task) => !task.done && isSameDay(new Date(task.dueDate), now))
    .map(
      (task): TodayItem => ({
        key: `task-${task._id}`,
        time: task.time ?? "",
        title: task.title,
        meta: ["Task", task.courseId?.name ?? "Personal", task.kind]
          .filter((text) => text)
          .join(" · "),
        palette: task.courseId?.palette ?? "gray",
        icon: "checkCircle",
        priority: isHighPriority(task.courseId?._id),
        over: false,
        target: { sheet: "task", task },
      }),
    );

  const todaysExams = exams
    .filter((exam) => isSameDay(new Date(exam.date), now))
    .map(
      (exam): TodayItem => ({
        key: `exam-${exam._id}`,
        time: exam.time,
        title: `${exam.courseId?.name ?? "Deleted course"} exam`,
        meta: `Exam · Ready ${exam.ready}%`,
        palette: exam.courseId?.palette ?? "gray",
        icon: "cal",
        priority: isHighPriority(exam.courseId?._id),
        over: false,
        target: { sheet: "exam", exam },
      }),
    );

  // sort keeps the same order for equal times: classes, then tasks, then exams.
  return [...classes, ...dueTasks, ...todaysExams].sort(byTime);
}

// How many tasks were marked done this week (Monday to Sunday).
// Tasks done before "doneAt" existed use the date of their last change instead.
export function doneThisWeek(tasks: Task[], today: Date) {
  // Monday of this week at midnight. getDay() gives 0 for Sunday, so Sunday goes back 6 days.
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - ((today.getDay() + 6) % 7),
  );
  return tasks.filter(
    (task) => task.done && new Date(task.doneAt ?? task.updatedAt) >= monday,
  ).length;
}
