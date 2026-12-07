// A time written "08:00" to "23:59". Mongoose's "match" lets an empty text through, which means "no time".
export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

// False when a class ends before it starts. Times like "08:00" and "10:00" compare correctly as text.
// When a time is missing there is nothing to compare, so it's fine.
export function classTimesInOrder(start: unknown, end: unknown) {
  if (typeof start !== "string" || typeof end !== "string") return true;
  if (start === "" || end === "") return true;
  return start < end;
}