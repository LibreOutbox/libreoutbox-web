import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { LoginForm } from "./login-form";

async function fillAndSubmit(
  user: ReturnType<typeof renderWithProviders>["user"],
  email: string,
  password: string,
) {
  if (email) {
    await user.type(screen.getByLabelText("Email"), email);
  }

  if (password) {
    await user.type(screen.getByLabelText("Password"), password);
  }

  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given empty fields, when submitting, then validation messages are shown and nothing is sent", async () => {
    // GIVEN
    const onSuccess = vi.fn();
    const { user } = renderWithProviders(<LoginForm onSuccess={onSuccess} />);

    // WHEN
    await fillAndSubmit(user, "", "");

    // THEN
    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("given valid credentials, when submitting, then the session is passed to onSuccess", async () => {
    // GIVEN
    let body: unknown;
    server.use(
      http.post(apiUrl("/api/v1/auth/login"), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildMe());
      }),
    );
    const onSuccess = vi.fn();
    const { user } = renderWithProviders(<LoginForm onSuccess={onSuccess} />);

    // WHEN
    await fillAndSubmit(user, "ada@example.com", "correct horse battery");

    // THEN
    await vi.waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(buildMe());
    });
    expect(body).toEqual({ email: "ada@example.com", password: "correct horse battery" });
  });

  it("given wrong credentials, when submitting, then a generic message is shown and the password is cleared", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/auth/login"), () =>
        HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED", "Bad credentials"), { status: 401 }),
      ),
    );
    const { user } = renderWithProviders(<LoginForm onSuccess={vi.fn()} />);

    // WHEN
    await fillAndSubmit(user, "ada@example.com", "wrong password");

    // THEN
    expect(await screen.findByText("Incorrect email or password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("given rate limiting, when submitting, then the server message is shown", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/auth/login"), () =>
        HttpResponse.json(
          apiErrorBody(429, "RATE_LIMITED", "Too many attempts. Try again in 30 seconds."),
          { status: 429 },
        ),
      ),
    );
    const { user } = renderWithProviders(<LoginForm onSuccess={vi.fn()} />);

    // WHEN
    await fillAndSubmit(user, "ada@example.com", "whatever");

    // THEN
    expect(
      await screen.findByText("Too many attempts. Try again in 30 seconds."),
    ).toBeInTheDocument();
  });

  it("given a server field error, when submitting, then it is shown on the field", async () => {
    // GIVEN
    server.use(
      http.post(apiUrl("/api/v1/auth/login"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
            { field: "email", message: "must be a well-formed email address" },
          ]),
          { status: 400 },
        ),
      ),
    );
    const { user } = renderWithProviders(<LoginForm onSuccess={vi.fn()} />);

    // WHEN
    await fillAndSubmit(user, "ada@example.com", "whatever");

    // THEN
    expect(await screen.findByText("Must be a well-formed email address.")).toBeInTheDocument();
  });
});
