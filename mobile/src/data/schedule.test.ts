import { todayItems } from "@/data/schedule";
import type { Course, Exam, Task } from "@/types";

// Wednesday 25 November 2026 at 15:00, on this computer's clock.
// Months count from 0 in JavaScript, so 10 is November.
const now = new Date(2026, 10, 25, 15, 0);
const today = new Date(2026, 10, 25).toISOString();
const tomorrow = new Date(2026, 10, 26).toISOString();
const WEDNESDAY = 3;

// Each helper fills in the fields a test doesn't care about.
// The test only writes the fields it checks.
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
    title: "Task",
    courseId: null,
    dueDate: today,
    priority: "None",
    done: false,
    updatedAt: today,
    ...fields,
  };
}

function makeExam(fields: Partial<Exam>): Exam {
  return {
    _id: "exam",
    courseId: { _id: "maths", name: "Maths", palette: "blue" },
    date: today,
    time: "09:00",
    ready: 50,
    topicsDone: 2,
    topicsTotal: 4,
    ...fields,
  };
}

describe("todayItems", () => {
  it("lists today's classes, tasks and exams, earliest first", () => {
    const courses = [
      makeCourse({ _id: "physics", name: "Physics", classDays: [WEDNESDAY], classStart: "14:00" }),
      makeCourse({ _id: "maths", name: "Maths", classDays: [WEDNESDAY], classStart: "08:00" }),
    ];
    const tasks = [makeTask({ title: "Lab report", time: "10:00" })];
    const exams = [makeExam({ time: "09:00" })];

    const items = todayItems(courses, tasks, exams, now);

    expect(items.map((item) => item.title)).toEqual(["Maths", "Maths exam", "Lab report", "Physics"]);
  });

  it("puts tasks without a time at the end", () => {
    const courses = [makeCourse({ classDays: [WEDNESDAY], classStart: "16:00" })];
    const tasks = [makeTask({ title: "Read chapter 2" })];

    const items = todayItems(courses, tasks, [], now);

    expect(items.map((item) => item.title)).toEqual(["Maths", "Read chapter 2"]);
  });

  it("leaves out other days, finished courses and done tasks", () => {
    const courses = [
      makeCourse({ _id: "monday", classDays: [1], classStart: "08:00" }),
      makeCourse({ _id: "finished", classDays: [WEDNESDAY], classStart: "08:00", completed: true }),
    ];
    const tasks = [
      makeTask({ _id: "done", done: true }),
      makeTask({ _id: "later", dueDate: tomorrow }),
    ];
    const exams = [makeExam({ date: tomorrow })];

    expect(todayItems(courses, tasks, exams, now)).toEqual([]);
  });

  it("marks the classes that have already ended", () => {
    const courses = [
      makeCourse({ _id: "morning", classDays: [WEDNESDAY], classStart: "08:00", classEnd: "10:00" }),
      makeCourse({ _id: "afternoon", classDays: [WEDNESDAY], classStart: "14:00", classEnd: "16:00" }),
    ];

    const [morning, afternoon] = todayItems(courses, [], [], now);

    expect(morning.over).toBe(true);
    expect(afternoon.over).toBe(false);
  });

  // The Priority badge: a High priority course, and the tasks of that course.
  it("marks the items of a High priority course", () => {
    const courses = [makeCourse({ classDays: [WEDNESDAY], classStart: "08:00", priority: "High" })];
    const tasks = [
      makeTask({ title: "Maths homework", courseId: { _id: "maths", name: "Maths", palette: "blue" } }),
      makeTask({ title: "Groceries" }),
    ];

    const items = todayItems(courses, tasks, [], now);

    expect(items.map((item) => [item.title, item.priority])).toEqual([
      ["Maths", true],
      ["Maths homework", true],
      ["Groceries", false],
    ]);
  });
});
