import { Router } from "express";
import mongoose from "mongoose";
import { Course } from "../models/Course";
import { Exam } from "../models/Exam";
import { requireAuth, AuthRequest } from "../middleware/requireAuth";

const router = Router();

// Every route in this file needs a valid token.
router.use(requireAuth);

// List the exams of the signed-in user, soonest first, with their course's name and color.
router.get("/", async (req: AuthRequest, res) => {
  try {
    const exams = await Exam.find({ userId: req.userId })
      .sort({ date: 1 })
      .populate("courseId", "name palette");
    res.json(exams);
  } catch (error) {
    res.status(500).json({ error: "Could not load exams" });
  }
});

// Add an exam for the signed-in user, on one of their own courses.
router.post("/", async (req: AuthRequest, res) => {
  const { courseId, date, time, ready, topicsDone, topicsTotal } =
    req.body ?? {};

  if (typeof courseId !== "string" || !mongoose.isObjectIdOrHexString(courseId)) {
    res.status(400).json({ error: "Choose a course" });
    return;
  }

  if (typeof date !== "string" || Number.isNaN(new Date(date).getTime())) {
    res.status(400).json({ error: "Exam date is invalid" });
    return;
  }

  try {
    // The course must belong to this user.
    const course = await Course.findOne({ _id: courseId, userId: req.userId });
    if (!course) {
      res.status(404).json({ error: "Course not found" });
      return;
    }

    const exam = await Exam.create({
      userId: req.userId,
      courseId,
      date,
      time,
      ready,
      topicsDone,
      topicsTotal,
    });
    res.status(201).json(exam);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not add exam" });
  }
});

// Delete one exam of the signed-in user.
router.delete("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid exam id" });
    return;
  }

  try {
    const exam = await Exam.findOneAndDelete({ _id: id, userId: req.userId });

    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    res.json({ message: "Exam deleted" });
  } catch (error) {
    res.status(500).json({ error: "Could not delete exam" });
  }
});

// Update one exam of the signed-in user (only the fields that are sent).
router.patch("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id;

  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ error: "Invalid exam id" });
    return;
  }

  const { courseId, date, time, ready, topicsDone, topicsTotal } = req.body ?? {};

  if (
    courseId !== undefined &&
    (typeof courseId !== "string" || !mongoose.isObjectIdOrHexString(courseId))
  ) {
    res.status(400).json({ error: "Choose a course" });
    return;
  }

  try {
    // A new course must belong to this user.
    if (courseId !== undefined) {
      const course = await Course.findOne({ _id: courseId, userId: req.userId });
      if (!course) {
        res.status(404).json({ error: "Course not found" });
        return;
      }
    }

    const exam = await Exam.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { courseId, date, time, ready, topicsDone, topicsTotal },
      { returnDocument: "after", runValidators: true },
    );

    if (!exam) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }

    res.json(exam);
  } catch (error) {
    if (
      error instanceof mongoose.Error.ValidationError ||
      error instanceof mongoose.Error.CastError
    ) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Could not update exam" });
  }
});

export default router;
