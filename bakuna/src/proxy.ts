
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export default async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Verify the user's authentication
  const { data, error } = await supabase.auth.getClaims();

  // Routes that require authentication
  const protectedRoutes = [
    "/dashboard",
    "/profile",
    "/patients",
    "/vaccinations",
    "/staff",
    "/health-worker",
  ];

  const pathname = request.nextUrl.pathname;

  const isProtectedRoute = protectedRoutes.some(
    (path) =>
      pathname === path ||
      pathname.startsWith(`${path}/`)
  );

  const isStaffRoute =
    pathname === "/staff" ||
    pathname.startsWith("/staff/") ||
    pathname === "/health-worker" ||
    pathname.startsWith("/health-worker/");

  // Redirect logged-out users to login
  if (isProtectedRoute && (error || !data?.claims)) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Allow only healthcare workers and admins into staff pages
  if (isStaffRoute && data?.claims?.sub) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.claims.sub)
      .single();

    if (
      profileError ||
      !profile ||
      !["health_worker", "admin"].includes(profile.role)
    ) {
      const dashboardUrl = new URL("/dashboard", request.url);
      return NextResponse.redirect(dashboardUrl);
    }
  }

  return response;
}

// Routes where the proxy should run
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/patients/:path*",
    "/vaccinations/:path*",
    "/staff/:path*",
    "/health-worker/:path*",
  ],
};
