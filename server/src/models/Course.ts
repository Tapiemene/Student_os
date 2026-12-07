import { model, Schema } from "mongoose";
import { TIME } from "../utils/classTimes";

const courseSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // The longest texts allowed keep one student from filling the database.
    name: { type: String, required: true, trim: true, maxlength: [100, "The course name can be 100 characters at most"] },
    code: { type: String, trim: true, maxlength: [30, "The course code can be 30 characters at most"] },
    term: { type: String, trim: true, maxlength: [40, "The term can be 40 characters at most"] },
    description: { type: String, trim: true, maxlength: [500, "The description can be 500 characters at most"] },
    palette: {
      type: String,
      enum: ["indigo", "green", "orange", "blue", "lilac", "pink", "gray"],
      default: "indigo",
    },
    icon: { type: String, default: "book", maxlength: 30 },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    completed: { type: Boolean, default: false },
    // When the class meets each week. Days are counted like Date.getDay(): 0 = Sunday, 1 = Monday... 6 = Saturday.
    classDays: [{ type: Number, min: 0, max: 6 }],
    // Times are written "08:00". An empty text means no time.
    classStart: { type: String, trim: true, default: "", match: TIME },
    classEnd: { type: String, trim: true, default: "", match: TIME },
    room: { type: String, trim: true, default: "", maxlength: [50, "The room can be 50 characters at most"] },
    // Set on the Academic preferences screen. High puts a "Priority" badge on Home.
    priority: {
      type: String,
      enum: ["High", "Normal", "Low"],
      default: "Normal",
    },
  },
  { timestamps: true },
);

export const Course = model("Course", courseSchema);
