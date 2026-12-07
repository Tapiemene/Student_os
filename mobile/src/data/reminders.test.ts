import { headsUp, planReminders } from "@/data/reminders";
import type { Course, Exam, Task } from "@/types";

// Wednesday 25 November 2026 at 15:00, on this computer's clock.
const now = new Date(2026, 10, 25, 15, 0);
const WEDNESDAY = 3;

// Midnight, a number of days after "now", as the server sends dates (text).
function day(daysFromNow: number) {
  return new Date(2026, 10, 25 + daysFromNow).toISOString();
}

function makeCourse(fields: Partial<Course>): Course {
  return {
    _id: "maths",
    name: "Maths",
    palette: "blue",
    icon: "book",
    progress: 0,
    completed: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    ...fields,
  };
}

function makeTask(fields: Partial<Task>): Task {
  return {
    _id: "task",
    title: "Lab report",
    courseId: null,
    dueDate: day(0),
    priority: "None",
    done: false,
    updatedAt: day(0),
    ...fields,
  };
}

function makeExam(fields: Partial<Exam>): Exam {
  return {
    _id: "exam",
    courseId: { _id: "maths", name: "Maths", palette: "blue" },
    date: day(3),
    time: "09:00",
    ready: 50,
    topicsDone: 2,
    topicsTotal: 4,
    ...fields,
  };
}

describe("planReminders", () => {
  it("reminds 15 minutes before each class, every week", () => {
    const course = makeCourse({ classDays: [WEDNESDAY], classStart: "14:00", classEnd: "16:00", room: "B204" });

    expect(planReminders([course], [], [], now)).toEqual([
      {
        id: "class-maths-3",
        title: "Maths in 15 minutes",
        body: "14:00–16:00 · B204",
        target: "/courses",
        // Wednesday is 4 for expo-notifications, which counts Sunday as 1.
        when: { weekday: 4, hour: 13, minute: 45 },
      },
    ]);
  });

  it("moves the reminder of a class just after midnight to the day before", () => {
    const [reminder] = planReminders([makeCourse({ classDays: [1], classStart: "00:10" })], [], [], now);

    // Monday 00:10 → Sunday 23:55.
    expect(reminder.when).toEqual({ weekday: 1, hour: 23, minute: 55 });
  });

  it("reminds of a task at 08:00 on its day, and of an exam at 18:00 the day before", () => {
    const reminders = planReminders([], [makeTask({ dueDate: day(2) })], [makeExam({ date: day(3) })], now);

    expect(reminders.map((reminder) => reminder.when)).toEqual([
      { date: new Date(2026, 10, 27, 8, 0) },
      { date: new Date(2026, 10, 27, 18, 0) },
    ]);
  });

  it("leaves out finished courses, done tasks and reminders already past", () => {
    const courses = [makeCourse({ classDays: [WEDNESDAY], classStart: "08:00", completed: true })];
    const tasks = [
      makeTask({ _id: "done", dueDate: day(2), done: true }),
      // Due today: 08:00 is already past at 15:00.
      makeTask({ _id: "today", dueDate: day(0) }),
    ];
    // Today: the evening before was yesterday.
    const exams = [makeExam({ date: day(0) })];

    expect(planReminders(courses, tasks, exams, now)).toEqual([]);
  });
});

describe("headsUp", () => {
  it("lists late tasks first, then exams this week, then tasks due soon", () => {
    const tasks = [
      makeTask({ _id: "late", title: "Essay", dueDate: day(-2) }),
      makeTask({ _id: "soon", title: "Lab report", dueDate: day(1) }),
    ];

    const items = headsUp([], tasks, [makeExam({ date: day(3) })], 0, 0, now);

    expect(items.map((item) => item.title)).toEqual([
      "Late: Essay",
      "Maths exam in 3 days",
      "Due tomorrow: Lab report",
    ]);
  });

  // So the red dot lights up once, a week before, and not again each day.
  it("counts an exam as new from a week before it", () => {
    const [item] = headsUp([], [], [makeExam({ date: day(3) })], 0, 0, now);

    expect(item.since).toEqual(new Date(2026, 10, 21));
  });

  it("lists today's classes that aren't over yet", () => {
    const courses = [
      makeCourse({ _id: "morning", name: "Maths", classDays: [WEDNESDAY], classStart: "08:00", classEnd: "10:00" }),
      makeCourse({ _id: "evening", name: "Physics", classDays: [WEDNESDAY], classStart: "16:00", classEnd: "18:00" }),
    ];

    const items = headsUp(courses, [], [], 0, 0, now);

    expect(items.map((item) => item.title)).toEqual(["Physics at 16:00"]);
  });

  it("warns once 80% of the monthly budget is spent", () => {
    expect(headsUp([], [], [], 700, 1000, now)).toEqual([]);

    const [item] = headsUp([], [], [], 850, 1000, now);
    expect(item.title).toBe("Budget check");
    expect(item.text).toBe("You've spent €850.00 of €1,000.00 this month.");
  });
});
