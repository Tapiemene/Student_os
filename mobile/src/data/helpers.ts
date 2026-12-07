// Small helpers for dates and money, used by many screens.

// Today at midnight, so day counts come out as whole numbers.
// It's worked out when the app starts.
const now = new Date();
export const TODAY = new Date(now.getFullYear(), now.getMonth(), now.getDate());

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function daysUntil(date: Date) {
  return Math.round((date.getTime() - TODAY.getTime()) / 86400000);
}

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// "Mon, Oct 26"
export function formatDate(date: Date) {
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}`;
}

function withCommas(whole: string) {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// 1080 → "€1,080.00"
export function euros(amount: number) {
  const [whole, cents] = amount.toFixed(2).split(".");
  return `€${withCommas(whole)}.${cents}`;
}

// 1080.5 → "€1,080"
export function wholeEuros(amount: number) {
  return `€${withCommas(String(Math.floor(amount)))}`;
}
