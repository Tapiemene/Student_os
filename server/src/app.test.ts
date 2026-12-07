import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import app from "./app";

describe("routes that need a token", () => {
  it("refuses to list courses without a token", async () => {
    const response = await request(app).get("/api/courses");
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Missing token" });
  });
  it("refuses a wrong token", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer not-a-real-token");
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Invalid or expired token" });
  });
});

describe("errors", () => {
  it("answers in JSON for an address that doesn't exist", async () => {
    const response = await request(app).get("/api/nothing-here");
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Not found" });
  });

  // Without the error handler, Express answers with an HTML page that shows details of the code.
  it("answers in JSON for a request that is not valid JSON", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "The request is not valid JSON" });
  });
});

describe("security headers", () => {
  it("doesn't say it's an Express server, and sends helmet's headers", async () => {
    const response = await request(app).get("/api/nothing-here");
    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
  });
});
