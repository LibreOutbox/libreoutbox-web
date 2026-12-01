import { screen } from "@testing-library/react";

import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/testing/render";

import { ErrorState } from "./error-state";

function apiError(status: number, code: string, field?: string) {
  return new ApiError({
    status,
    code,
    message: "Template was not found.",
    traceId: "t-1",
    fieldErrors: field ? [{ field, code: "INVALID", message: "has an invalid value" }] : [],
  });
}

describe("ErrorState", () => {
  it.each([
    ["a missing resource", apiError(404, "NOT_FOUND")],
    ["a malformed id", apiError(400, "VALIDATION_FAILED", "id")],
  ])("given %s, when rendering, then it reads not found without a retry", (_, error) => {
    // WHEN
    renderWithProviders(<ErrorState error={error} onRetry={vi.fn()} />);

    // THEN
    expect(screen.getByText("Not found")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });

  it("given an invalid query parameter, when rendering, then the error and a retry are shown", () => {
    // WHEN
    renderWithProviders(
      <ErrorState error={apiError(400, "VALIDATION_FAILED", "cursor")} onRetry={vi.fn()} />,
    );

    // THEN
    expect(screen.getByText("Could not load this data")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("given a server error, when retrying, then the retry is called", async () => {
    // GIVEN
    const onRetry = vi.fn();
    const { user } = renderWithProviders(
      <ErrorState error={apiError(500, "INTERNAL_ERROR")} onRetry={onRetry} />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByText("Reference: t-1")).toBeInTheDocument();
  });
});
