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
