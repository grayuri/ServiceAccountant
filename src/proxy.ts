import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isLoggedIn = !!session;
  const isLoginPage = nextUrl.pathname === "/login";

  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/", nextUrl));
  }

  const role = session?.user?.role;
  const adminOnlyPaths = ["/dashboard", "/materials", "/stock-entries", "/services", "/losses", "/users", "/orders"];
  const isAdminPath = adminOnlyPaths.some((p) => nextUrl.pathname.startsWith(p));

  if (isLoggedIn && isAdminPath && role !== "ADMINISTRATOR") {
    return NextResponse.redirect(new URL("/pdv", nextUrl));
  }

  if (isLoggedIn && nextUrl.pathname === "/") {
    if (role === "ADMINISTRATOR") {
      return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }
    return NextResponse.redirect(new URL("/pdv", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|uploads).*)"],
};
