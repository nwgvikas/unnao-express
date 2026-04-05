"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function hasAdminCookie() {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((c) => c.trim().startsWith("admin_logged_in=1"));
}

export default function AdminHomeLayout({ children }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const ok = hasAdminCookie();
    if (!ok) router.replace("/backoffice");
    setChecked(true);
  }, [router]);

  if (!checked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
              Admin Console
            </p>
            <h1 className="text-sm font-semibold text-slate-900">
              Content Management Panel
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg border border-[#003049]/25 bg-[#003049]/5 px-3 py-1.5 text-xs font-medium text-[#003049] transition hover:bg-[#003049]/10"
            >
              Notifications
            </button>
            <button
              type="button"
              className="rounded-lg bg-[#003049] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#00263a]"
            >
              New Post
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-slate-200 bg-white/85">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Admin Panel v1.0</p>
          <p>Copyright {new Date().getFullYear()} AppPanel. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
