"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderTree,
  Grid3X3,
  ListChecks,
  ListTree,
  PlusSquare,
  Settings,
} from "lucide-react";

const menuItems = [
  { label: "Dashboard", href: "/admin/home" },
  { label: "Category", href: "/admin/home/category" },
  { label: "Sub Category", href: "/admin/home/sub-category" },
  { label: "Post List", href: "/admin/home/post-list" },
  { label: "Create Post", href: "/admin/home/create-post" },
  {
    label: "Setting",
    children: [
      { label: "General Setting", href: "/admin/home/settings/general" },
      { label: "Profile", href: "/admin/home/settings/profile" },
      { label: "Password Change", href: "/admin/home/settings/password-change" },
    ],
  },
];

const menuIcons = {
  Dashboard: Grid3X3,
  Category: FolderTree,
  "Sub Category": ListTree,
  "Post List": ListChecks,
  "Create Post": PlusSquare,
  Setting: Settings,
};

export default function AdminSidebar() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState(
    pathname.startsWith("/admin/home/settings") ? "Setting" : "",
  );
  const activeMenu =
    menuItems.find((item) => item.href && pathname.startsWith(item.href))?.label ||
    menuItems.find((item) =>
      item.children?.some((child) => pathname.startsWith(child.href)),
    )?.label ||
    openMenu ||
    "Dashboard";

  return (
    <aside className="border-b border-slate-200 bg-white/95 shadow-[0_8px_30px_rgba(15,23,42,0.04)] backdrop-blur lg:sticky lg:top-0 lg:h-[calc(100vh-57px)] lg:w-72 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="px-4 py-6">
        <div className="rounded-2xl bg-[#003049] p-4 text-white shadow-md">
          <p className="text-[11px] uppercase tracking-[0.18em] text-white/80">
            Admin Panel
          </p>
          <h1 className="mt-1 text-xl font-semibold">App Dashboard</h1>
          <p className="mt-1 text-xs text-white/80">
            Manage content and settings
          </p>
        </div>
      </div>
      <nav className="overflow-x-hidden px-3 pb-5">
        <p className="mb-2 pl-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          Main Menu
        </p>
        <ul className="m-0 space-y-2">
          {menuItems.map((item) => {
            const ItemIcon = menuIcons[item.label];
            const isActive = activeMenu === item.label;
            const commonClassName = `group relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-2.5 py-2.5 text-left text-sm font-medium transition ${
              isActive
                ? "border-[#003049]/20 bg-[#003049]/10 text-[#003049] shadow-sm"
                : "border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50"
            }`;
            return (
              <li key={item.label} className="list-none">
                {item.href ? (
                  <Link href={item.href} className={commonClassName}>
                    <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[10px] font-semibold transition ${
                            isActive
                              ? "bg-[#003049]/15 text-[#003049]"
                              : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                          }`}
                        >
                          <ItemIcon size={14} />
                        </span>
                        <span className="truncate">{item.label}</span>
                    </span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      item.children
                        ? setOpenMenu((prev) => (prev === item.label ? "" : item.label))
                        : setOpenMenu(item.label)
                    }
                    className={commonClassName}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[10px] font-semibold transition ${
                            isActive
                              ? "bg-[#003049]/15 text-[#003049]"
                              : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                          }`}
                        >
                          <ItemIcon size={14} />
                        </span>
                        <span className="truncate">{item.label}</span>
                    </span>
                    <span className="ml-2">
                      {item.children ? (
                        <span className="pr-1 text-xs text-slate-500">
                          {openMenu === item.label ? "▾" : "▸"}
                        </span>
                      ) : null}
                    </span>
                  </button>
                )}
                {item.children && openMenu === item.label ? (
                  <ul className="mt-1 ml-10 space-y-1 rounded-lg bg-[#003049]/5 p-1.5">
                    {item.children.map((subItem) => (
                      <li key={subItem.label}>
                        <Link
                          href={subItem.href}
                          className={`block w-full rounded-md px-2 py-1.5 text-left text-xs font-medium transition ${
                            pathname.startsWith(subItem.href)
                              ? "bg-white text-[#003049]"
                              : "text-slate-600 hover:bg-white hover:text-[#003049]"
                          }`}
                        >
                          {subItem.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="hidden px-4 pb-6 pt-2 lg:block">
        <div className="rounded-xl border border-[#003049]/20 bg-[#003049]/5 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[#003049]">
            Quick Tip
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Use Reports to export weekly business summary.
          </p>
        </div>
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="text-xs text-slate-500">Signed in as</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-800">Admin User</p>
        </div>
      </div>
    </aside>
  );
}
