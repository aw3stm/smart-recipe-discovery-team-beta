// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LoginForm from "./LoginForm";

const mockPush = vi.fn();
const mockLogin = vi.fn();
const mockFetch = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    login: mockLogin,
  }),
}));

function fillValidForm() {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "test@stud.noroff.no" },
  });

  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password123" },
  });
}

function submitForm() {
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
}

describe("Login form", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders all login fields", () => {
    render(<LoginForm />);

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("displays validation errors for empty fields", () => {
    render(<LoginForm />);

    submitForm();

    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("displays a validation error for an invalid email", () => {
    render(<LoginForm />);

    fillValidForm();

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "test@gmail.com" },
    });

    submitForm();

    expect(
      screen.getByText("Please use a valid Noroff student email"),
    ).toBeInTheDocument();

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("logs in a valid user, displays success and redirects to home", async () => {
    const mockUser = {
      name: "test_user",
      email: "test@stud.noroff.no",
      avatar: { url: "", alt: "" },
      banner: { url: "", alt: "" },
    };

    mockFetch.mockResolvedValue(
      new Response(JSON.stringify(mockUser), {
        status: 200,
      }),
    );

    render(<LoginForm />);

    fillValidForm();
    submitForm();

    expect(mockFetch).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "test@stud.noroff.no",
        password: "password123",
      }),
    });

    expect(await screen.findByText(/Login successful/)).toBeInTheDocument();

    expect(mockLogin).toHaveBeenCalledWith(mockUser);

    expect(screen.getByRole("button", { name: "Login" })).toBeDisabled();

    expect(mockPush).not.toHaveBeenCalled();

    await waitFor(
      () => {
        expect(mockPush).toHaveBeenCalledWith("/");
      },
      { timeout: 4000 },
    );
  });

  it("displays API errors when login fails", async () => {
    mockFetch.mockResolvedValue(
      new Response(JSON.stringify({ message: "Invalid email or password" }), {
        status: 401,
      }),
    );

    render(<LoginForm />);

    fillValidForm();
    submitForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );

    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
