import { afterAll, afterEach, beforeAll, describe, expect, it } from "@jest/globals";
import request from "supertest";
import app from "../app";
import { Course } from "../models/Course";
import { User } from "../models/User";
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from "../testDatabase";
import { signUpAndLogIn, TEST_PASSWORD } from "../testUsers";
import { testOutbox } from "../utils/email";

// During the tests, the emails aren't sent: they go to testOutbox (see utils/email.ts).

// The code in the last email "sent".
function lastCode() {
  return testOutbox[testOutbox.length - 1].code;
}

const alex = { name: "Alex", email: "alex@example.com", password: "password123" };

beforeAll(startTestDatabase, 30000);
afterEach(async () => {
  await clearTestDatabase();
  // Empty the outbox, so each test starts with no emails.
  testOutbox.length = 0;
});
afterAll(stopTestDatabase);

// Signs Alex up, then types the emailed code, like the app does.
async function signUpAndVerify() {
  await request(app).post("/api/auth/signup").send(alex);
  return request(app).post("/api/auth/verify-email").send({ email: alex.email, code: lastCode() });
}

describe("sign up", () => {
  it("creates an account and emails a 6-digit code", async () => {
    const response = await request(app).post("/api/auth/signup").send(alex);
    expect(response.status).toBe(201);
    expect(response.body.name).toBe("Alex");
    expect(response.body.needsVerification).toBe(true);
    expect(testOutbox).toHaveLength(1);
    expect(lastCode()).toMatch(/^\d{6}$/);
  });

  // The server saves emails in small letters, so the same email in capitals is still taken.
  it("refuses an email that is already used", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...alex, email: "ALEX@example.com" });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: "This email is already used" });
  });

  it("refuses something that isn't an email", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...alex, email: "alex.example.com" });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Enter a valid email address" });
  });

  it("refuses a password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...alex, password: "short" });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Password must be at least 8 characters" });
  });

  // bcrypt would only read the first 72 bytes and ignore the rest without a word.
  it("refuses a password longer than 72 characters", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...alex, password: "a".repeat(73) });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Password must be at most 72 characters" });
  });
});

describe("email check", () => {
  it("refuses to log in before the email is checked", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: alex.password });
    expect(response.status).toBe(403);
    expect(response.body.needsVerification).toBe(true);
  });

  it("signs in with the right code", async () => {
    const response = await signUpAndVerify();
    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe("string");
  });

  it("stops accepting codes after 5 wrong ones, even the right one", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    const rightCode = lastCode();
    const wrongCode = rightCode === "000000" ? "111111" : "000000";

    for (let attempt = 1; attempt <= 5; attempt++) {
      const wrong = await request(app)
        .post("/api/auth/verify-email")
        .send({ email: alex.email, code: wrongCode });
      expect(wrong.body).toEqual({ error: "This code is not right" });
    }

    const right = await request(app)
      .post("/api/auth/verify-email")
      .send({ email: alex.email, code: rightCode });
    expect(right.status).toBe(400);
    expect(right.body).toEqual({ error: "Too many wrong codes. Ask for a new one." });
  });

  it("refuses a code after 15 minutes", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    // Make the code look old, instead of waiting 15 minutes.
    await User.updateOne(
      { email: alex.email },
      { "emailCode.expiresAt": new Date(Date.now() - 1000) },
    );

    const response = await request(app)
      .post("/api/auth/verify-email")
      .send({ email: alex.email, code: lastCode() });
    expect(response.body).toEqual({ error: "This code has expired. Ask for a new one." });
  });

  it("sends a new code, but not twice in the same minute", async () => {
    await request(app).post("/api/auth/signup").send(alex);

    const tooSoon = await request(app).post("/api/auth/resend-code").send({ email: alex.email });
    expect(tooSoon.status).toBe(429);

    // Make the first code look 2 minutes old.
    await User.updateOne(
      { email: alex.email },
      { "emailCode.sentAt": new Date(Date.now() - 2 * 60 * 1000) },
    );
    const resent = await request(app).post("/api/auth/resend-code").send({ email: alex.email });
    expect(resent.status).toBe(200);
    expect(testOutbox).toHaveLength(2);
  });

  // The same answer as for a real account, so nobody can use it to find out who has one.
  it("gives the same answer for an email without an account", async () => {
    const response = await request(app)
      .post("/api/auth/resend-code")
      .send({ email: "nobody@example.com" });
    expect(response.status).toBe(200);
    expect(testOutbox).toHaveLength(0);
  });
});

describe("log in", () => {
  it("gives a token for the right password", async () => {
    await signUpAndVerify();
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: alex.password });
    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe("string");
  });

  it("refuses a wrong password", async () => {
    await signUpAndVerify();
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: "wrong-password" });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Email or password is incorrect" });
  });

  // Sam has his own email, so the wrong passwords of the other tests don't count here.
  it("stops after 10 wrong passwords, even the right one", async () => {
    await signUpAndLogIn("sam@example.com");

    for (let attempt = 1; attempt <= 10; attempt++) {
      const wrong = await request(app)
        .post("/api/auth/login")
        .send({ email: "sam@example.com", password: "wrong-password" });
      expect(wrong.status).toBe(401);
    }

    const right = await request(app)
      .post("/api/auth/login")
      .send({ email: "sam@example.com", password: TEST_PASSWORD });
    expect(right.status).toBe(429);
  });
});

describe("forgot password", () => {
  it("sets a new password with the emailed code, and signs out the old sessions", async () => {
    const oldSession = await signUpAndLogIn(alex.email);
    // Tokens count time in seconds: wait one, so the new password is newer than the old token.
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const asked = await request(app).post("/api/auth/forgot-password").send({ email: alex.email });
    expect(asked.status).toBe(200);
    const reset = await request(app)
      .post("/api/auth/reset-password")
      .send({ email: alex.email, code: lastCode(), password: "new-password-456" });
    expect(reset.status).toBe(200);

    const oldSessionNow = await request(app).get("/api/auth/me").set("Authorization", oldSession);
    expect(oldSessionNow.status).toBe(401);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: "new-password-456" });
    expect(login.status).toBe(200);
  }, 10000);

  it("gives the same answer for an email without an account", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" });
    expect(response.status).toBe(200);
    expect(testOutbox).toHaveLength(0);
  });
});

describe("account", () => {
  it("changes the password only with the right current password", async () => {
    const session = await signUpAndLogIn(alex.email);

    const wrong = await request(app)
      .patch("/api/auth/me/password")
      .set("Authorization", session)
      .send({ currentPassword: "not-my-password", newPassword: "new-password-456" });
    expect(wrong.status).toBe(400);

    const right = await request(app)
      .patch("/api/auth/me/password")
      .set("Authorization", session)
      .send({ currentPassword: TEST_PASSWORD, newPassword: "new-password-456" });
    expect(right.status).toBe(200);

    // The phone that changed it gets a new token, which works.
    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${right.body.token}`);
    expect(me.status).toBe(200);
  });

  it("deletes the account and everything in it", async () => {
    const session = await signUpAndLogIn(alex.email);
    await request(app).post("/api/courses").set("Authorization", session).send({ name: "Maths" });

    const wrong = await request(app)
      .delete("/api/auth/me")
      .set("Authorization", session)
      .send({ password: "not-my-password" });
    expect(wrong.status).toBe(400);

    const deleted = await request(app)
      .delete("/api/auth/me")
      .set("Authorization", session)
      .send({ password: TEST_PASSWORD });
    expect(deleted.status).toBe(200);

    expect(await User.countDocuments()).toBe(0);
    expect(await Course.countDocuments()).toBe(0);
    // The token of a deleted account stops working.
    const me = await request(app).get("/api/auth/me").set("Authorization", session);
    expect(me.status).toBe(401);
  });
});

describe("profile", () => {
  it("gives the signed-in user, without the password hash or the email code", async () => {
    const verified = await signUpAndVerify();

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${verified.body.token}`);
    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Alex");
    expect(response.body.passwordHash).toBeUndefined();
    expect(response.body.emailCode).toBeUndefined();
  });
});
