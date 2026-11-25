import { describe, expect, it } from "@jest/globals";
import { classTimesInOrder } from "./classTimes";

describe("classTimesInOrder", () => {
  it("accepts a class that ends after it starts", () => {
    expect(classTimesInOrder("08:00", "10:00")).toBe(true);
  });
  it("refuses a class that ends before it starts", () => {
    expect(classTimesInOrder("10:00", "08:00")).toBe(false);
  });
  it("refuses a class that starts and ends at the same time", () => {
    expect(classTimesInOrder("10:00", "10:00")).toBe(false);
  });
  it("accepts a missing time", () => {
    expect(classTimesInOrder("", "10:00")).toBe(true);
  });
  it("accepts a value that is not text", () => {
    expect(classTimesInOrder(undefined, "10:00")).toBe(true);
  });
});
