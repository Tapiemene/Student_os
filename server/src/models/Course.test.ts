import { describe, expect, it } from "@jest/globals";
import { Types } from "mongoose";
import { Course } from "./Course";

// A valid course, plus the fields given. A field given here replaces the one before it.
function makeCourse(fields: object) {
  return new Course({ userId: new Types.ObjectId(), name: "Maths", ...fields });
}

describe("Course model", () => {
  it("accepts a course with only a name, and fills the default values", async () => {
    const course = makeCourse({});
    await expect(course.validate()).resolves.toBeUndefined();
    expect(course.priority).toBe("Normal");
    expect(course.classStart).toBe("");
    expect(course.classDays).toEqual([]);
  });

  it("refuses a name made only of spaces", async () => {
    await expect(makeCourse({ name: "   " }).validate()).rejects.toThrow("name");
  });

  it("refuses an hour that doesn't exist", async () => {
    await expect(makeCourse({ classStart: "25:00" }).validate()).rejects.toThrow("classStart");
  });

  // "9:00" would come after "10:00" when compared as text, so it must be written "09:00".
  it("refuses a time written with one digit", async () => {
    await expect(makeCourse({ classStart: "9:00" }).validate()).rejects.toThrow("classStart");
  });

  it("accepts a course without class times", async () => {
    await expect(makeCourse({ classStart: "", classEnd: "" }).validate()).resolves.toBeUndefined();
  });

  it("refuses a day outside 0 to 6", async () => {
    await expect(makeCourse({ classDays: [1, 7] }).validate()).rejects.toThrow("classDays");
  });

  it("refuses an unknown priority", async () => {
    await expect(makeCourse({ priority: "Urgent" }).validate()).rejects.toThrow("priority");
  });

  // Trimming happens when the value is set, so there's nothing to wait for.
  it("trims the room", () => {
    expect(makeCourse({ room: "  B204 " }).room).toBe("B204");
  });
});
