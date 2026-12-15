
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const COOKIE_NAME = "schoolToken";

const DASHBOARDS = {
  admin: "/admin-dashboard",
  teacher: "/teacher-dashboard",
  "account-officer": "/account-officer-dashboard",
  student: "/student-dashboard",
  guardian: "/guardian-dashboard",
} as const;

type AccountRole = keyof typeof DASHBOARDS;

const PROTECTED_ROUTES: {
  path: string;
  role: AccountRole;
}[] = [
  { path: "/admin", role: "admin" },
  { path: "/teacher", role: "teacher" },
  { path: "/account-officer", role: "account-officer" },
  { path: "/guardian", role: "guardian" },
];

function isAccountRole(value: unknown): value is AccountRole {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(DASHBOARDS, value)
  );
}

function clearAuthCookie(response: NextResponse) {
  response.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow the initial admin registration page.
  if (pathname === "/admin/register") {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const jwtSecret = process.env.JWT_SECRET;

  const protectedRoute = PROTECTED_ROUTES.find(
    (route) =>
      pathname === route.path ||
      pathname.startsWith(`${route.path}/`),
  );

  const isLoginPage = pathname === "/login";

  // Protect dashboard routes when no token exists.
  if (!token) {
    if (protectedRoute) {
      const loginUrl = new URL("/login", request.url);

      loginUrl.searchParams.set("callbackUrl", pathname);

      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if (!jwtSecret) {
    console.error("JWT_SECRET is missing.");

    return NextResponse.json(
      { message: "Authentication is not configured." },
      { status: 500 },
    );
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);

    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      !isAccountRole(decoded.role)
    ) {
      throw new Error("Invalid authentication token.");
    }

    const role = decoded.role;

    // Check whether the user is accessing the correct dashboard.
    if (protectedRoute && protectedRoute.role !== role) {
      return NextResponse.redirect(
        new URL(DASHBOARDS[role], request.url),
      );
    }

    // Redirect authenticated users away from login.
    if (isLoginPage) {
      return NextResponse.redirect(
        new URL(DASHBOARDS[role], request.url),
      );
    }

    return NextResponse.next();
  } catch (error) {
    console.error("PROXY AUTHENTICATION ERROR:", error);

    const response = protectedRoute
      ? NextResponse.redirect(new URL("/login", request.url))
      : NextResponse.next();

    return clearAuthCookie(response);
  }
}

export const config = {
  matcher: [
    "/login",
    "/admin/:path*",
    "/teacher/:path*",
    "/account-officer/:path*",
    "/guardian/:path*",
  ],
};
