import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatSort, parseSort, type SortState } from "@/lib/api/pagination";

type SortOption = { field: string; label: string };

type DataTableSortSelectProps = {
  options: readonly SortOption[];
  sort: SortState | null;
  onSortChange: (sort: SortState | null) => void;
};

/** The phone layout's replacement for sortable column headers. */
export function DataTableSortSelect({ options, sort, onSortChange }: DataTableSortSelectProps) {
  const fields = options.map((option) => option.field);

  return (
    <NativeSelect
      aria-label="Sort by"
      className="mb-2 w-full"
      value={formatSort(sort) ?? ""}
      onChange={(event) => {
        onSortChange(parseSort(event.target.value, fields));
      }}
    >
      <NativeSelectOption value="">Default order</NativeSelectOption>
      {options.flatMap((option) => [
        <NativeSelectOption key={`${option.field}-asc`} value={`${option.field},asc`}>
          {option.label} (ascending)
        </NativeSelectOption>,
        <NativeSelectOption key={`${option.field}-desc`} value={`${option.field},desc`}>
          {option.label} (descending)
        </NativeSelectOption>,
      ])}
    </NativeSelect>
  );
}
