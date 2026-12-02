import { useState } from "react";
export function useRowSelection(rowIds: string[]) {
  const ids = [...new Set(rowIds)];
  const [selected, setSelected] = useState<string[]>([]);
  const signature = JSON.stringify(ids);
  const [scope, setScope] = useState(signature);
  if (scope !== signature || selected.some((id) => !ids.includes(id))) {
    setScope(signature);
    setSelected(selected.filter((id) => ids.includes(id)));
  }
  return {
    selected,
    setSelected,
    toggle: (id: string) =>
      setSelected((current) =>
        current.includes(id)
          ? current.filter((value) => value !== id)
          : [...current, id],
      ),
    all: ids.length > 0 && ids.every((id) => selected.includes(id)),
    toggleAll: () =>
      setSelected(
        ids.length > 0 && ids.every((id) => selected.includes(id)) ? [] : ids,
      ),
  };
}
