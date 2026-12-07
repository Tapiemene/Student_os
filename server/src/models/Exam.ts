import { model, Schema } from "mongoose";
import { TIME } from "../utils/classTimes";

const examSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    date: { type: Date, required: true },
    time: { type: String, trim: true, default: "09:00", match: TIME },
    ready: { type: Number, min: 0, max: 100, default: 0 },
    topicsDone: { type: Number, min: 0, default: 0 },
    topicsTotal: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

export const Exam = model("Exam", examSchema);
