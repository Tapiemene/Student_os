// False when a class ends before it starts. Times like "08:00" and "10:00" compare correctly as text.
// When a time is missing there is nothing to compare, so it's fine.
export function classTimesInOrder(start: unknown, end: unknown) {
  if (typeof start !== "string" || typeof end !== "string") return true;
  if (start === "" || end === "") return true;
  return start < end;
}