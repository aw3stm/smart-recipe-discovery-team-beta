import { NextResponse } from "next/server";
import { loginUser, AuthError } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user: unknown = await request.json().catch(() => {
      throw new AuthError("Invalid JSON request.", 400);
    });

    const isValidUser =
      typeof user === "object" &&
      user !== null &&
      "email" in user &&
      "password" in user &&
      typeof user.email === "string" &&
      typeof user.password === "string";

    if (!isValidUser) {
      return NextResponse.json(
        { message: "Invalid login data." },
        { status: 400 },
      );
    }

    if (!user.email.trim() || !user.password.trim()) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 },
      );
    }

    const emailRegex = /^[^\s@]+@stud\.noroff\.no$/i;

    if (!emailRegex.test(user.email)) {
      return NextResponse.json(
        { message: "Please enter a valid Noroff email address." },
        { status: 400 },
      );
    }

    const result = await loginUser({
      email: user.email,
      password: user.password,
    });

    const { name, email, avatar, banner, accessToken } = result;

    const response = NextResponse.json({
      name,
      email,
      avatar,
      banner,
    });

    response.cookies.set("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return response;
  } catch (error) {
    const message =
      error instanceof AuthError
        ? error.message
        : "Login failed. Please try again.";

    const status = error instanceof AuthError ? error.status : 500;

    return NextResponse.json({ message }, { status });
  }
}
