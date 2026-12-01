export type MobileRole = "primary" | "meta" | "actions" | "hidden";

/**
 * Where a column goes in the phone card layout: the first column is the card title, a column with
 * the id `actions` becomes the card's action row, every other column a labelled value.
 */
export function mobileRoleOf(column: { id: string; mobile?: MobileRole }, index: number) {
  if (column.mobile) {
    return column.mobile;
  }

  if (column.id === "actions") {
    return "actions";
  }

  return index === 0 ? "primary" : "meta";
}
