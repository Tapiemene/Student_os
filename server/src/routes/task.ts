import { Router } from "express";
import mongoose from "mongoose";
import { Course } from "../models/Course";
import { Task } from "../models/Task";
import { requireAuth, AuthRequest } from "../middleware/requireAuth";

const router = Router();

// Every route in this file needs a valid token.
router.use(requireAuth);

// List the tasks of the signed-in user, soonest first, with their course's name and color.
router.get("/", async (req: AuthRequest, res) => {
  try {
    const tasks = await Task.find({ userId: req.userId })
      .sort({ dueDate: 1, time: 1 })
      .populate("courseId", "name palette");
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: "Could not load tasks" });
  }
});

// Add a task for the signed-in user. Without a course, it's a personal task.
router.post("/", async (req: AuthRequest, res) => {
  const { title, courseId, kind, dueDate, time, priority } = req.body ?? {};
  const hasCourse = courseId !== undefined && courseId !== null;

  if (typeof title !== "string" || title.trim() === "") {
    res.status(400).json({ error: "Task title is required" });
    return;
  }

  if (hasCourse && (typeof courseId !== "string" || !mongoose.isObjectIdOrHexString(courseId))) {
    res.status(400).json({ error: "Invalid course" });
    return;
  }

  if (typeof dueDate !== "string" || Number.isNaN(new Date(dueDate).getTime())) {
    res.status(400).json({ error: "Due date is invalid" });
    return;
  }

  try {
    // A linked course must belong to this user.
    if (hasCourse) {
      const course = await Course.findOne({ _id: courseId, userId: req.userId });
      if (!course) {
        res.status(404).json({ error: "Course not found" });
        return;
      }
    }

    const task = await Task.create({
      userId: req.userId,
      title,
      courseId: hasCourse ? courseId : null,
      kind,
      dueDate,
      time,
      priority,
    });
    res.status(201).json(task);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not add task" });
  }
});

// Delete one task of the signed-in user.
router.delete("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid task id" });
    return;
  }

  try {
    const task = await Task.findOneAndDelete({ _id: id, userId: req.userId });

    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    res.json({ message: "Task deleted" });
  } catch (error) {
    res.status(500).json({ error: "Could not delete task" });
  }
});

// Update one task of the signed-in user (only the fields that are sent).
// The Tasks screen uses it to mark a task done and to move it to another day.
router.patch("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid task id" });
    return;
  }

  const { title, courseId, kind, dueDate, time, priority, done } = req.body ?? {};
  // courseId: not sent = keep it, null = make it a personal task, an id = link it to that course.
  const changesCourse = courseId !== undefined && courseId !== null;

  if (title !== undefined && (typeof title !== "string" || title.trim() === "")) {
    res.status(400).json({ error: "Task title cannot be empty" });
    return;
  }

  if (changesCourse && (typeof courseId !== "string" || !mongoose.isObjectIdOrHexString(courseId))) {
    res.status(400).json({ error: "Invalid course" });
    return;
  }

  // Only the Tasks screen's check button sends "done", and it always flips it.
  // So done: true means "marked done now", and done: false clears the date.
  let doneAt: Date | null | undefined;
  if (done === true) doneAt = new Date();
  if (done === false) doneAt = null;

  try {
    // A linked course must belong to this user.
    if (changesCourse) {
      const course = await Course.findOne({ _id: courseId, userId: req.userId });
      if (!course) {
        res.status(404).json({ error: "Course not found" });
        return;
      }
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { title, courseId, kind, dueDate, time, priority, done, doneAt },
      { returnDocument: "after", runValidators: true },
    );

    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    res.json(task);
  } catch (error) {
    if (
      error instanceof mongoose.Error.ValidationError ||
      error instanceof mongoose.Error.CastError
    ) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not update task" });
  }
});

export default router;
