import { TZDate } from "@date-fns/tz";

export function workspaceDueDate(value: string, timeZone: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new TZDate(year, month - 1, day, 12, 0, 0, timeZone).toISOString();
}
