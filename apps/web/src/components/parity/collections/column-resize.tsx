import { useRef } from "react";
import { useTranslation } from "react-i18next";
export function ColumnResize({
  label,
  width,
  onChange,
}: {
  label: string;
  width: number;
  onChange: (width: number) => void;
}) {
  const { t } = useTranslation();
  const drag = useRef<{ x: number; width: number } | null>(null);
  const change = (value: number) =>
    onChange(Math.max(72, Math.min(800, Math.round(value))));
  return (
    <span
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={t("parity:collections.resizeColumn", { name: label })}
      aria-valuemin={72}
      aria-valuemax={800}
      aria-valuenow={width}
      className="absolute inset-y-0 right-0 w-2 cursor-col-resize touch-none border-r border-border/40 hover:bg-primary/20 focus-visible:bg-primary/20"
      onPointerDown={(event) => {
        event.preventDefault();
        drag.current = { x: event.clientX, width };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (drag.current)
          change(drag.current.width + event.clientX - drag.current.x);
      }}
      onPointerUp={(event) => {
        drag.current = null;
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          change(width + (event.key === "ArrowRight" ? 16 : -16));
        }
      }}
    />
  );
}
