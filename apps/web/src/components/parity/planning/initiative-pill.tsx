import { Link } from "@tanstack/react-router";
import { initiativeColor } from "./initiative-color";
export function InitiativePill({
  workspaceId,
  initiative,
}: {
  workspaceId: string;
  initiative: { id: string; name: string; color: string | null };
}) {
  const color = initiativeColor(initiative);
  return (
    <Link
      to="/dashboard/workspace/$workspaceId/initiatives/$initiativeId"
      params={{ workspaceId, initiativeId: initiative.id }}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-1 text-xs"
      style={{
        borderColor: color,
        backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
      }}
    >
      <span
        aria-hidden="true"
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="truncate">{initiative.name}</span>
    </Link>
  );
}
