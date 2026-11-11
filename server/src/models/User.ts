import { Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    university: { type: String, trim: true },
    program: { type: String, trim: true },
    year: { type: Number, min: 1, max: 8 },
    monthlyBudget: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

export const User = model("User", userSchema);
