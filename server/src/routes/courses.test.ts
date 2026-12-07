import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "@jest/globals";
import request from "supertest";
import app from "../app";
import {
  clearTestDatabase,
  startTestDatabase,
  stopTestDatabase,
} from "../testDatabase";
import { signUpAndLogIn } from "../testUsers";

beforeAll(startTestDatabase, 30000);
afterEach(clearTestDatabase);
afterAll(stopTestDatabase);

const maths = {
  name: "Maths",
  classDays: [2, 4],
  classStart: "14:00",
  classEnd: "16:00",
};

describe("courses", () => {
  it("adds a course and lists it", async () => {
    const alex = await signUpAndLogIn("alex@example.com");

    const created = await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send(maths);
    expect(created.status).toBe(201);
    expect(created.body.priority).toBe("Normal");

    const list = await request(app)
      .get("/api/courses")
      .set("Authorization", alex);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe("Maths");
  });

  it("refuses a class that ends before it starts", async () => {
    const alex = await signUpAndLogIn("alex@example.com");

    const response = await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send({ ...maths, classStart: "16:00", classEnd: "14:00" });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "A class must end after it starts",
    });
  });

  // The Academic preferences screen sends only { priority }.
  it("changes only the fields that are sent", async () => {
    const alex = await signUpAndLogIn("alex@example.com");
    const created = await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send(maths);

    const response = await request(app)
      .patch(`/api/courses/${created.body._id}`)
      .set("Authorization", alex)
      .send({ priority: "High" });
    expect(response.status).toBe(200);
    expect(response.body.priority).toBe("High");
    expect(response.body.name).toBe("Maths");
    expect(response.body.classStart).toBe("14:00");
  });

  // Only the end is sent: it must still come after the start that is saved.
  it("compares a single new time with the saved one", async () => {
    const alex = await signUpAndLogIn("alex@example.com");
    const created = await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send(maths);

    const response = await request(app)
      .patch(`/api/courses/${created.body._id}`)
      .set("Authorization", alex)
      .send({ classEnd: "13:00" });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "A class must end after it starts" });
  });

  it("deletes a course with its exams, and keeps its tasks as personal tasks", async () => {
    const alex = await signUpAndLogIn("alex@example.com");
    const created = await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send(maths);
    const courseId = created.body._id;
    await request(app)
      .post("/api/exams")
      .set("Authorization", alex)
      .send({ courseId, date: "2026-12-15" });
    await request(app)
      .post("/api/tasks")
      .set("Authorization", alex)
      .send({ title: "Revise chapter 4", courseId, dueDate: "2026-12-10" });

    const response = await request(app)
      .delete(`/api/courses/${courseId}`)
      .set("Authorization", alex);
    expect(response.status).toBe(200);

    const exams = await request(app)
      .get("/api/exams")
      .set("Authorization", alex);
    expect(exams.body).toEqual([]);

    const tasks = await request(app)
      .get("/api/tasks")
      .set("Authorization", alex);
    expect(tasks.body).toHaveLength(1);
    expect(tasks.body[0].courseId).toBeNull();
  });
});

describe("another student's courses", () => {
  it("are not listed", async () => {
    const alex = await signUpAndLogIn("alex@example.com");
    const sam = await signUpAndLogIn("sam@example.com");
    await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send(maths);

    const list = await request(app)
      .get("/api/courses")
      .set("Authorization", sam);
    expect(list.body).toEqual([]);
  });

  it("cannot be changed or deleted", async () => {
    const alex = await signUpAndLogIn("alex@example.com");
    const sam = await signUpAndLogIn("sam@example.com");
    const created = await request(app)
      .post("/api/courses")
      .set("Authorization", alex)
      .send(maths);
    const path = `/api/courses/${created.body._id}`;

    const changed = await request(app)
      .patch(path)
      .set("Authorization", sam)
      .send({ name: "Hacked" });
    expect(changed.status).toBe(404);

    const deleted = await request(app).delete(path).set("Authorization", sam);
    expect(deleted.status).toBe(404);

    // Alex's course is still there, unchanged.
    const list = await request(app)
      .get("/api/courses")
      .set("Authorization", alex);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe("Maths");
  });
});
