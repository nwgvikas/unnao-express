"use client";

import AdminSidebar from "../components/admin-sidebar";
import { useState } from "react";

const categories = [
  { name: "Technology", slug: "technology", posts: 42, status: "Active" },
  { name: "Business", slug: "business", posts: 28, status: "Active" },
  { name: "Lifestyle", slug: "lifestyle", posts: 19, status: "Draft" },
  { name: "Education", slug: "education", posts: 16, status: "Active" },
];

export default function CategoryPage() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex w-full flex-col lg:flex-row">
      <AdminSidebar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Category</h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage blog categories and their publishing status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="rounded-lg bg-[#003049] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00263a]"
          >
            + Add Category
          </button>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Slug</th>
                  <th className="py-2 pr-4 font-medium">Posts</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((item) => (
                  <tr key={item.slug} className="border-t border-slate-200">
                    <td className="py-3 pr-4 font-medium text-slate-800">{item.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{item.slug}</td>
                    <td className="py-3 pr-4">{item.posts}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.status === "Active"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {isOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Add Category</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Create a new category for your posts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-md px-2 py-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form className="space-y-4">
              <div>
                <label htmlFor="category-name" className="mb-1 block text-sm font-medium text-slate-700">
                  Category Name
                </label>
                <input
                  id="category-name"
                  type="text"
                  placeholder="e.g. Technology"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                />
              </div>
              <div>
                <label htmlFor="category-slug" className="mb-1 block text-sm font-medium text-slate-700">
                  Slug
                </label>
                <input
                  id="category-slug"
                  type="text"
                  placeholder="e.g. technology"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                />
              </div>
              <div>
                <label htmlFor="category-status" className="mb-1 block text-sm font-medium text-slate-700">
                  Status
                </label>
                <select
                  id="category-status"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                  defaultValue="Active"
                >
                  <option>Active</option>
                  <option>Draft</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg bg-[#003049] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00263a]"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
