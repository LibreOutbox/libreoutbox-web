import { screen } from "@testing-library/react";

import { Button } from "@/components/ui/button";
import { renderWithProviders } from "@/testing/render";

import { ConfirmDialog } from "./confirm-dialog";

describe("ConfirmDialog", () => {
  it("given a confirmed action, when it succeeds, then the dialog closes", async () => {
    // GIVEN
    const onConfirm = vi.fn(() => Promise.resolve());
    const { user } = renderWithProviders(
      <ConfirmDialog
        trigger={<Button>Delete</Button>}
        title="Delete contact?"
        description="This cannot be undone."
        confirmLabel="Delete forever"
        destructive
        onConfirm={onConfirm}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete forever" }));

    // THEN
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => {
      expect(screen.queryByText("Delete contact?")).not.toBeInTheDocument();
    });
  });

  it("given a failing action, when confirming, then the dialog stays open for a retry", async () => {
    // GIVEN
    const onConfirm = vi.fn(() => Promise.reject(new Error("nope")));
    const onOpenChange = vi.fn();
    const { user } = renderWithProviders(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Revoke key?"
        description="Clients using it stop working."
        onConfirm={onConfirm}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    // THEN
    expect(screen.getByText("Revoke key?")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("given an open dialog, when cancelling, then nothing runs", async () => {
    // GIVEN
    const onConfirm = vi.fn(() => Promise.resolve());
    const { user } = renderWithProviders(
      <ConfirmDialog
        trigger={<Button>Open</Button>}
        title="Sure?"
        description="Really."
        onConfirm={onConfirm}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    // THEN
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
