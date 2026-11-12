import { model, Schema } from "mongoose";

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
  },
  { timestamps: true },
);

export const Course = model("Course", courseSchema);
