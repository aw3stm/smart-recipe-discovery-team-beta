// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { registerUser } from "@/lib/auth";
import RegisterForm from "./RegisterForm";

const mockPush = vi.fn();

vi.mock("@/lib/auth", () => ({
  registerUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

function fillValidForm() {
  fireEvent.change(screen.getByLabelText("Username"), {
    target: { value: "test_user" },
  });

  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "test@stud.noroff.no" },
  });

  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password123" },
  });
}

function submitForm() {
  fireEvent.click(screen.getByRole("button", { name: "Let's get cooking!" }));
}

describe("Registration form", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders all registration fields", () => {
    render(<RegisterForm />);

    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("displays validation errors for empty fields", () => {
    render(<RegisterForm />);

    submitForm();

    expect(screen.getByText("Username is required")).toBeInTheDocument();
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("displays validation errors for invalid credentials", () => {
    render(<RegisterForm />);

    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "test!" },
    });

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "test@gmail.com" },
    });

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "123" },
    });

    submitForm();

    expect(
      screen.getByText("Only letters, numbers and underscores are allowed"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Please use a valid Noroff student email"),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Password must be at least 8 characters"),
    ).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("registers a valid user, displays success and redirects to login", async () => {
    vi.mocked(registerUser).mockResolvedValue({
      name: "test_user",
      email: "test@stud.noroff.no",
    });

    render(<RegisterForm />);

    fillValidForm();
    submitForm();

    expect(registerUser).toHaveBeenCalledWith({
      name: "test_user",
      email: "test@stud.noroff.no",
      password: "password123",
    });

    expect(
      await screen.findByText(/Registration successful/),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Let's get cooking!" }),
    ).toBeDisabled();

    expect(mockPush).not.toHaveBeenCalled();

    await waitFor(
      () => {
        expect(mockPush).toHaveBeenCalledWith("/login");
      },
      { timeout: 4000 },
    );
  });

  it("displays API errors when registration fails", async () => {
    vi.mocked(registerUser).mockRejectedValue(new Error("User already exists"));

    render(<RegisterForm />);

    fillValidForm();
    submitForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "User already exists",
    );

    expect(mockPush).not.toHaveBeenCalled();
  });
});
