import { model, Schema } from "mongoose";

// "08:00" to "23:59". Mongoose lets an empty text through.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const courseSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true },
    term: { type: String, trim: true },
    description: { type: String, trim: true },
    palette: {
      type: String,
      enum: ["indigo", "green", "orange", "blue", "lilac", "pink", "gray"],
      default: "indigo",
    },
    icon: { type: String, default: "book" },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    completed: { type: Boolean, default: false },
    // When the class meets each week. Days are counted like Date.getDay(): 0 = Sunday, 1 = Monday... 6 = Saturday.
    classDays: [{ type: Number, min: 0, max: 6 }],
    // Times are written "08:00". An empty text means no time.
    classStart: { type: String, trim: true, default: "", match: TIME },
    classEnd: { type: String, trim: true, default: "", match: TIME },
    room: { type: String, trim: true, default: "" },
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
