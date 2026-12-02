import { expect, it } from "vite-plus/test";
import { workspaceDueDate } from "./workspace-due-date";
it.each([
  "Asia/Tokyo",
  "America/Los_Angeles",
  "Pacific/Kiritimati",
  "Pacific/Pago_Pago",
  "Europe/Berlin",
])("keeps the selected calendar day in workspace zone %s", (zone) => {
  for (const date of ["2026-12-16", "2026-03-08", "2026-11-01"]) {
    const saved = workspaceDueDate(date, zone);
    expect(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(saved)),
    ).toBe(date);
  }
});
