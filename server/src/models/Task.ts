import { model, Schema } from "mongoose";
import { TIME } from "../utils/classTimes";

const taskSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: [200, "The title can be 200 characters at most"] },
    // null = a personal task, not linked to a course.
    courseId: { type: Schema.Types.ObjectId, ref: "Course", default: null },
    kind: { type: String, trim: true, maxlength: 50 },
    dueDate: { type: Date, required: true },
    // "14:00", or empty for a task without a time.
    time: { type: String, trim: true, match: TIME },
    priority: { type: String, enum: ["None", "Medium", "High"], default: "None" },
    done: { type: Boolean, default: false },
    // When the task was marked done (null while it isn't). Home counts the tasks done this week with it.
    doneAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Task = model("Task", taskSchema);
