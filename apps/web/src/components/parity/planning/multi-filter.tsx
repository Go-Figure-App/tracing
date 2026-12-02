import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
export function MultiFilter({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: { id: string; name: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const { t } = useTranslation();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          aria-label={label}
          aria-pressed={value.length > 0}
        >
          {label}
          {value.length ? ` (${value.length})` : ""}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="max-h-72 w-64 overflow-auto p-2" align="end">
        <fieldset>
          <legend className="px-2 text-xs text-muted-foreground">
            {label}
          </legend>
          {choices.map((choice) => (
            <label
              key={choice.id}
              className="flex items-center gap-2 rounded p-2 text-sm hover:bg-accent"
            >
              <input
                type="checkbox"
                checked={value.includes(choice.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...value, choice.id]
                      : value.filter((id) => id !== choice.id),
                  )
                }
              />
              {choice.name}
            </label>
          ))}
        </fieldset>
        <Button size="sm" variant="ghost" onClick={() => onChange([])}>
          {t("parity:views.clearFilters")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
