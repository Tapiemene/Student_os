import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

// The last code emailed to the student: to check their email ("verify") or to choose a new password ("reset").
// Only a hash of the code is saved, like the password.
const emailCodeSchema = new Schema(
  {
    hash: { type: String, required: true },
    purpose: { type: String, enum: ["verify", "reset"], required: true },
    expiresAt: { type: Date, required: true },
    // Wrong codes typed so far. After 5, the code stops working.
    attempts: { type: Number, default: 0 },
    sentAt: { type: Date, required: true },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: [80, "Your name can be 80 characters at most"] },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
    // When the password was last changed. Tokens made before it stop working.
    passwordChangedAt: { type: Date },
    // False until the student types the code emailed at sign up.
    // Accounts made before the email check don't have this field, and keep working.
    emailVerified: { type: Boolean },
    emailCode: { type: emailCodeSchema },
    university: { type: String, trim: true, maxlength: [100, "The university can be 100 characters at most"] },
    program: { type: String, trim: true, maxlength: [100, "The program can be 100 characters at most"] },
    year: { type: Number, min: 1, max: 8 },
    monthlyBudget: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

// What res.json(user) sends: never the password hash or the email code, even by mistake.
// It's set here, after the schema, so TypeScript can still work out the schema's types.
userSchema.set("toJSON", {
  transform: (_document: unknown, user: Record<string, unknown>) => {
    delete user.passwordHash;
    delete user.passwordChangedAt;
    delete user.emailCode;
    return user;
  },
});

export const User = model("User", userSchema);

// One user loaded from the database, with save() and the other Mongoose functions.
export type UserDocument = HydratedDocument<InferSchemaType<typeof userSchema>>;
