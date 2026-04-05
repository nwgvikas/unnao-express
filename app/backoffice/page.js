"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

function setAdminCookie() {
  document.cookie =
    "admin_logged_in=1; path=/; max-age=" +
    60 * 60 * 24 * 7 +
    "; SameSite=Lax";
}

export default function Backoffice() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@gmail.com");
  const [password, setPassword] = useState("admin1234");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setPending(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        console.error("Supabase signIn error:", signInError);
        setError(signInError.message || "Login failed.");
        return;
      }

      const user = data?.user ?? data?.session?.user ?? null;
      if (!user?.id) {
        setError("Login succeeded but no user returned. Check Supabase config.");
        return;
      }

      const { data: adminRow, error: adminSelectError } = await supabase
        .from("admins")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (adminSelectError) {
        console.error("Supabase admins select error:", adminSelectError);
        setError(adminSelectError.message || "Admin check failed.");
        return;
      }

      if (!adminRow) {
        setError(
          "You are not authorized to access Admin. Add this user id into `public.admins`."
        );
        return;
      }

      setAdminCookie();
      router.replace("/admin/home");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-blue-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#003049]/5 px-3 py-1 text-sm font-semibold text-[#003049]">
            Admin Login
          </div>
          <h1 className="mt-3 text-xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to manage content</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              placeholder="admin@example.com"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Password</label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="current-password"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              placeholder="Enter password"
              required
            />
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-2xl bg-[#003049] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#00263a] disabled:opacity-70"
          >
            {pending ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="mt-5 text-xs text-slate-500">Uses Supabase Auth + checks `public.admins` row.</div>
      </div>
    </div>
  );
}