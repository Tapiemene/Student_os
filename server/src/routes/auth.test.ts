import { afterAll, afterEach, beforeAll, describe, expect, it } from "@jest/globals";
import request from "supertest";
import app from "../app";
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from "../testDatabase";

const alex = { name: "Alex", email: "alex@example.com", password: "password123" };

beforeAll(startTestDatabase, 30000);
afterEach(clearTestDatabase);
afterAll(stopTestDatabase);

describe("sign up", () => {
  it("creates an account", async () => {
    const response = await request(app).post("/api/auth/signup").send(alex);
    expect(response.status).toBe(201);
    expect(response.body.name).toBe("Alex");
    expect(response.body.email).toBe("alex@example.com");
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

  it("refuses a password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...alex, password: "short" });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Password must be at least 8 characters" });
  });
});

describe("log in", () => {
  it("gives a token for the right password", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: alex.password });
    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe("string");
  });

  it("refuses a wrong password", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: "wrong-password" });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Email or password is incorrect" });
  });
});

describe("profile", () => {
  it("gives the signed-in user, without the password hash", async () => {
    await request(app).post("/api/auth/signup").send(alex);
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: alex.email, password: alex.password });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.token}`);
    expect(response.status).toBe(200);
    expect(response.body.name).toBe("Alex");
    expect(response.body.passwordHash).toBeUndefined();
  });
});