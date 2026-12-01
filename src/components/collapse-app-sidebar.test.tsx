import { screen } from "@testing-library/react";
import { useState } from "react";

import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { renderWithProviders } from "@/testing/render";

import { CollapseAppSidebar } from "./collapse-app-sidebar";

function SidebarState() {
  const { open } = useSidebar();

  return <p>{open ? "sidebar open" : "sidebar closed"}</p>;
}

function Harness() {
  const [editing, setEditing] = useState(true);

  return (
    <SidebarProvider>
      <SidebarState />
      {editing ? <CollapseAppSidebar /> : null}
      <button
        type="button"
        onClick={() => {
          setEditing(false);
        }}
      >
        Leave editor
      </button>
    </SidebarProvider>
  );
}

describe("CollapseAppSidebar", () => {
  it("given an open sidebar, when an editor mounts and unmounts, then it collapses and reopens", async () => {
    // GIVEN
    const { user } = renderWithProviders(<Harness />);

    // WHEN
    const whileEditing = await screen.findByText("sidebar closed");
    await user.click(screen.getByRole("button", { name: "Leave editor" }));

    // THEN
    expect(whileEditing).toBeInTheDocument();
    expect(await screen.findByText("sidebar open")).toBeInTheDocument();
  });
});
