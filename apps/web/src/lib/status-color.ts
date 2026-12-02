export function statusColor(status: string, isFinal = false) {
  if (["canceled", "cancelled"].includes(status))
    return "text-red-600 dark:text-red-400";
  if (isFinal || ["completed", "done"].includes(status))
    return "text-green-600 dark:text-green-400";
  if (["started", "active", "in-progress"].includes(status))
    return "text-amber-600 dark:text-amber-400";
  if (status === "paused") return "text-orange-600 dark:text-orange-400";
  if (status === "in-review") return "text-violet-600 dark:text-violet-400";
  return "text-muted-foreground";
}
