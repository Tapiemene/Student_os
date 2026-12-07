import { Router } from "express";
import mongoose from "mongoose";
import { Course } from "../models/Course";
import { Exam } from "../models/Exam";
import { Task } from "../models/Task";
import { classTimesInOrder } from "../utils/classTimes";
import { requireAuth, AuthRequest } from "../middleware/requireAuth";

const router = Router();

// Every route in this file needs a valid token.
router.use(requireAuth);


// List the courses of the signed-in user, newest first.
router.get("/", async (req: AuthRequest, res) => {
  try {
    const courses = await Course.find({ userId: req.userId }).sort({
      createdAt: -1,
    });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: "Could not load courses" });
  }
});

// Add a course for the signed-in user.
router.post("/", async (req: AuthRequest, res) => {
  const {
    name,
    code,
    term,
    description,
    palette,
    icon,
    classDays,
    classStart,
    classEnd,
    room,
    priority,
  } = req.body ?? {};

  if (typeof name !== "string" || name.trim() === "") {
    res.status(400).json({ error: "Course name is required" });
    return;
  }

  if (!classTimesInOrder(classStart, classEnd)) {
    res.status(400).json({ error: "A class must end after it starts" });
    return;
  }

  try {
    const course = await Course.create({
      userId: req.userId,
      name,
      code,
      term,
      description,
      palette,
      icon,
      classDays,
      classStart,
      classEnd,
      room,
      priority,
    });
    res.status(201).json(course);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not add course" });
  }
});

// Delete one course of the signed-in user.
router.delete("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid course id" });
    return;
  }

  try {
    const course = await Course.findOneAndDelete({
      _id: id,
      userId: req.userId,
    });

    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    // Its exams go with it. Its tasks stay, as personal tasks.
    await Exam.deleteMany({ courseId: id, userId: req.userId });
    await Task.updateMany({ courseId: id, userId: req.userId }, { courseId: null });

    res.json({ message: "Course deleted" });
  } catch (error) {
    res.status(500).json({ error: "Could not delete course" });
  }
});

// Update one course of the signed-in user (only the fields that are sent).
router.patch("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid course id" });
    return;
  }

  const {
    name,
    code,
    term,
    description,
    palette,
    icon,
    progress,
    completed,
    classDays,
    classStart,
    classEnd,
    room,
    priority,
  } = req.body ?? {};

  if (name !== undefined && (typeof name !== "string" || name.trim() === "")) {
    res.status(400).json({ error: "Course name cannot be empty" });
    return;
  }

  if (!classTimesInOrder(classStart, classEnd)) {
    res.status(400).json({ error: "A class must end after it starts" });
    return;
  }

  try {
    // Only one of the two times sent: compare it with the time already saved.
    if ((classStart === undefined) !== (classEnd === undefined)) {
      const saved = await Course.findOne({ _id: id, userId: req.userId }).select("classStart classEnd");
      if (saved && !classTimesInOrder(classStart ?? saved.classStart, classEnd ?? saved.classEnd)) {
        res.status(400).json({ error: "A class must end after it starts" });
        return;
      }
    }

    // The Academic preferences screen sends only { priority }: the other fields stay as they are.
    const course = await Course.findOneAndUpdate(
      { _id: id, userId: req.userId },
      {
        name,
        code,
        term,
        description,
        palette,
        icon,
        progress,
        completed,
        classDays,
        classStart,
        classEnd,
        room,
        priority,
      },
      { returnDocument: "after", runValidators: true },
    );

    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    res.json(course);
  } catch (error) {
    if (
      error instanceof mongoose.Error.ValidationError ||
      error instanceof mongoose.Error.CastError
    ) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not update course" });
  }
});

export default router;
