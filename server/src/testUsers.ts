import bcrypt from "bcryptjs";
import request from "supertest";
import app from "./app";
import { User } from "./models/User";

export const TEST_PASSWORD = "password123";

// Makes a student whose email is already checked, logs them in,
// and gives back the Authorization header their requests need.
// It skips sign up and the emailed code: those have their own tests in routes/auth.test.ts.
export async function signUpAndLogIn(email: string) {
  await User.create({
    name: "Student",
    email,
    // Cost 4 instead of 10 makes the hash quick. The tests don't need it to be slow.
    passwordHash: await bcrypt.hash(TEST_PASSWORD, 4),
    emailVerified: true,
  });
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email, password: TEST_PASSWORD });
  return `Bearer ${login.body.token}`;
}
