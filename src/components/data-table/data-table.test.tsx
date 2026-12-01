import { screen } from "@testing-library/react";

import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/testing/render";
import { stubPhoneViewport } from "@/testing/viewport";

import { DataTable, type DataTableColumn } from "./data-table";

type Row = { id: string; name: string };

const columns: DataTableColumn<Row>[] = [
  { id: "name", header: "Name", cell: (row) => row.name },
  { id: "id", header: "ID", cell: (row) => row.id, className: "font-mono" },
];

describe("DataTable", () => {
  it("given rows, when rendering, then headers and cells are shown and clicks report the row", async () => {
    // GIVEN
    const onRowClick = vi.fn();
    const { user } = renderWithProviders(
      <DataTable
        columns={columns}
        data={[{ id: "1", name: "Ada" }]}
        getRowId={(row) => row.id}
        empty="none"
        onRowClick={onRowClick}
        caption="People"
      />,
    );

    // WHEN
    await user.click(screen.getByText("Ada"));

    // THEN
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "1" })).toHaveClass("font-mono");
    expect(onRowClick).toHaveBeenCalledWith({ id: "1", name: "Ada" });
  });

  it("given a phone, when rendering rows, then each row is a card with labelled values and an action row", async () => {
    // GIVEN
    stubPhoneViewport();
    const onRowClick = vi.fn();
    const onAction = vi.fn();
    const withActions: DataTableColumn<Row>[] = [
      ...columns,
      {
        id: "actions",
        header: <span className="sr-only">Actions</span>,
        cell: () => (
          <button type="button" onClick={onAction}>
            Delete
          </button>
        ),
      },
    ];
    const { user } = renderWithProviders(
      <DataTable
        columns={withActions}
        data={[{ id: "1", name: "Ada" }]}
        getRowId={(row) => row.id}
        empty="none"
        onRowClick={onRowClick}
        caption="People"
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByText("Ada"));

    // THEN
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "People" })).toBeInTheDocument();
    expect(screen.getByRole("term")).toHaveTextContent("ID");
    expect(screen.getByRole("definition")).toHaveTextContent("1");
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("given a first load, when rendering, then a skeleton is shown", () => {
    // WHEN
    renderWithProviders(
      <DataTable
        columns={columns}
        data={undefined}
        isLoading
        getRowId={(row) => row.id}
        empty="none"
      />,
    );

    // THEN
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
  });

  it("given no rows, when rendering, then the empty state is shown", () => {
    // WHEN
    renderWithProviders(
      <DataTable
        columns={columns}
        data={[]}
        getRowId={(row) => row.id}
        empty={<p>Nothing here</p>}
      />,
    );

    // THEN
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("given a load error, when retrying, then the retry callback runs", async () => {
    // GIVEN
    const onRetry = vi.fn();
    const error = new ApiError({ status: 500, code: "INTERNAL_ERROR", message: "Server exploded" });
    const { user } = renderWithProviders(
      <DataTable
        columns={columns}
        data={undefined}
        error={error}
        onRetry={onRetry}
        getRowId={(row) => row.id}
        empty="none"
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(screen.getByText("Server exploded")).toBeInTheDocument();
    expect(onRetry).toHaveBeenCalled();
  });

  it("given a sortable column, when clicking its header, then the sort cycles ascending, descending, default", async () => {
    // GIVEN
    const onSortChange = vi.fn();
    const sortable: DataTableColumn<Row>[] = [
      { ...columns[0], sortField: "name" } as DataTableColumn<Row>,
    ];
    const { user, rerender } = renderWithProviders(
      <DataTable
        columns={sortable}
        data={[{ id: "1", name: "Ada" }]}
        getRowId={(row) => row.id}
        empty="none"
        sort={null}
        onSortChange={onSortChange}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: /Name/ }));
    rerender(
      <DataTable
        columns={sortable}
        data={[{ id: "1", name: "Ada" }]}
        getRowId={(row) => row.id}
        empty="none"
        sort={{ field: "name", direction: "asc" }}
        onSortChange={onSortChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: /Name/ }));

    // THEN
    expect(onSortChange).toHaveBeenNthCalledWith(1, { field: "name", direction: "asc" });
    expect(onSortChange).toHaveBeenNthCalledWith(2, { field: "name", direction: "desc" });
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("given a phone and sortable columns, when choosing a sort, then the select reports it", async () => {
    // GIVEN
    stubPhoneViewport();
    const onSortChange = vi.fn();
    const sortable: DataTableColumn<Row>[] = [
      { ...columns[0], sortField: "name" } as DataTableColumn<Row>,
    ];
    const { user } = renderWithProviders(
      <DataTable
        columns={sortable}
        data={[{ id: "1", name: "Ada" }]}
        getRowId={(row) => row.id}
        empty="none"
        sort={null}
        onSortChange={onSortChange}
      />,
    );

    // WHEN
    await user.selectOptions(screen.getByRole("combobox", { name: "Sort by" }), "name,desc");

    // THEN
    expect(onSortChange).toHaveBeenCalledWith({ field: "name", direction: "desc" });
  });

  it("given an empty page and pagination, when rendering, then the controls stay to go back", () => {
    // WHEN
    renderWithProviders(
      <DataTable
        columns={columns}
        data={[]}
        getRowId={(row) => row.id}
        empty={<p>Nothing here</p>}
        pagination={<nav aria-label="Pagination" />}
      />,
    );

    // THEN
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });
});
