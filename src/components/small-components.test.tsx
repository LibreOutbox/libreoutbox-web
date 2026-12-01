import { fireEvent, screen } from "@testing-library/react";
import { Inbox } from "lucide-react";
import { useState } from "react";

import { renderWithProviders } from "@/testing/render";

import { CopyButton } from "./copy-button";
import { DurationInput } from "./duration-input";
import { EmailPreviewFrame } from "./email-preview-frame";
import { EmptyState } from "./empty-state";
import { PageHeader } from "./page-header";
import { StatCard } from "./stat-card";
import { StatusBadge, toneForStatus } from "./status-badge";

describe("StatusBadge", () => {
  it.each([
    ["SENT", "success"],
    ["FAILED", "danger"],
    ["PAUSED", "warning"],
    ["QUEUED", "info"],
    ["SOMETHING_NEW", "neutral"],
  ])("given %s, when picking a tone, then it is %s", (status, tone) => {
    // WHEN
    const result = toneForStatus(status);

    // THEN
    expect(result).toBe(tone);
  });

  it("given a status, when rendering, then a readable label is shown", () => {
    // WHEN
    renderWithProviders(<StatusBadge status="TIMED_OUT" />);

    // THEN
    expect(screen.getByText("Timed out")).toBeInTheDocument();
  });
});

describe("CopyButton", () => {
  it("given clipboard access, when clicking, then the value is copied and the label confirms it", async () => {
    // GIVEN
    const { user } = renderWithProviders(<CopyButton value="lo_secret" />);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    // WHEN
    await user.click(screen.getByRole("button", { name: "Copy" }));

    // THEN
    expect(writeText).toHaveBeenCalledWith("lo_secret");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  it("given the clipboard is blocked, when clicking, then the label does not change", async () => {
    // GIVEN
    const { user } = renderWithProviders(<CopyButton value="x" size="icon-sm" label="Copy link" />);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    // THEN
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });
});

function StatefulDuration({
  initial,
  onChange,
}: {
  initial: string;
  onChange: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);

  return (
    <DurationInput
      id="d"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe("DurationInput", () => {
  it.each([
    ["P2D", "4", "P4D"],
    ["", "3", "P3D"],
  ])(
    "given %j, when typing an amount, then an ISO duration is emitted",
    async (value, typed, expected) => {
      // GIVEN
      const onChange = vi.fn();
      const { user } = renderWithProviders(
        <StatefulDuration initial={value} onChange={onChange} />,
      );

      // WHEN
      await user.click(screen.getByRole("spinbutton"));
      fireEvent.change(screen.getByRole("spinbutton"), { target: { value: typed } });

      // THEN
      expect(onChange).toHaveBeenLastCalledWith(expected);
    },
  );

  it("given a unit change, when selecting hours, then the amount keeps its value", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(<DurationInput id="d" value="P2D" onChange={onChange} />);

    // WHEN
    await user.selectOptions(screen.getByLabelText("Unit"), "hours");

    // THEN
    expect(onChange).toHaveBeenCalledWith("PT2H");
  });

  it("given a mixed duration, when editing, then it is edited as raw ISO text", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <DurationInput id="d" value="P1DT2H" onChange={onChange} />,
    );

    // WHEN
    await user.type(screen.getByRole("textbox"), "m");

    // THEN
    expect(onChange).toHaveBeenCalledWith("P1DT2HM");
  });
});

describe("EmailPreviewFrame", () => {
  it("given untrusted HTML, when rendering, then it is placed in a fully sandboxed iframe with a restrictive CSP", () => {
    // WHEN
    renderWithProviders(<EmailPreviewFrame html="<p>Hello</p><script>alert(1)</script>" />);

    // THEN
    const frame = screen.getByTitle("Email preview");
    expect(frame).toHaveAttribute("sandbox", "");
    expect(frame.getAttribute("srcdoc")).toContain("default-src 'none'");
    expect(frame.getAttribute("srcdoc")).toContain("<p>Hello</p>");
  });

  it("given links that would navigate the frame itself, when rendering, then no href reaches the iframe", () => {
    // WHEN
    renderWithProviders(
      <EmailPreviewFrame html='<a href="https://example.com/reset?t=1" target="_self">Reset</a>' />,
    );

    // THEN
    const frame = screen.getByTitle("Email preview");
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("srcdoc")).toContain("<a>Reset</a>");
    expect(frame.getAttribute("srcdoc")).not.toContain("example.com");
  });
});

describe("layout helpers", () => {
  it("given header, empty state and stat card props, when rendering, then their content is visible", () => {
    // WHEN
    renderWithProviders(
      <>
        <PageHeader
          title="Contacts"
          description="People you email."
          eyebrow="Audience"
          actions={<button type="button">New</button>}
        />
        <EmptyState
          icon={Inbox}
          title="No messages"
          description="Send one."
          action={<button type="button">Send</button>}
        />
        <StatCard label="Sent" value="42" hint="last 30 days" icon={Inbox} />
        <StatCard label="Opened" value="0" loading />
      </>,
    );

    // THEN
    expect(screen.getByRole("heading", { name: "Contacts" })).toBeInTheDocument();
    expect(screen.getByText("No messages")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });
});
