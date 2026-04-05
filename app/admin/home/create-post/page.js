"use client";

import { useEffect, useState } from "react";
import AdminSidebar from "../components/admin-sidebar";
import DescriptionEditor from "../components/description-editor";

export default function CreatePostPage() {
  const [postType, setPostType] = useState("");
  const [imagePreviews, setImagePreviews] = useState([]);

  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  useEffect(() => {
    if (postType !== "image" && imagePreviews.length > 0) {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setImagePreviews([]);
    }
  }, [postType, imagePreviews]);

  function handleImageChange(e) {
    const files = Array.from(e.target.files ?? []);
    setImagePreviews((prev) => {
      prev.forEach((url) => URL.revokeObjectURL(url));
      return files.map((file) => URL.createObjectURL(file));
    });
  }

  return (
    <div className="flex w-full flex-col lg:flex-row">
      <AdminSidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6">
          <h2 className="text-2xl font-semibold">Create Post</h2>
          <p className="mt-1 text-sm text-slate-500">Write and publish a new post.</p>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <form className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="title">
                  Title
                </label>
                <input
                  id="title"
                  type="text"
                  placeholder="Enter post title"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="category">
                  Category
                </label>
                <select
                  id="category"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select category
                  </option>
                  <option>Technology</option>
                  <option>Business</option>
                  <option>Lifestyle</option>
                  <option>Education</option>
                </select>
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-slate-700"
                  htmlFor="sub-category"
                >
                  Sub Category
                </label>
                <select
                  id="sub-category"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select sub category
                  </option>
                  <option>Web Development</option>
                  <option>Startups</option>
                  <option>Fitness</option>
                  <option>Career Tips</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="post-type">
                  Post Type
                </label>
                <select
                  id="post-type"
                  value={postType}
                  onChange={(e) => setPostType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                >
                  <option value="" disabled>
                    Select post type
                  </option>
                  <option value="url">URL</option>
                  <option value="image">Image</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="status">
                  Status
                </label>
                <select
                  id="status"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                  defaultValue="Draft"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>

              {postType === "url" ? (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="post-url">
                    URL
                  </label>
                  <input
                    id="post-url"
                    type="url"
                    placeholder="https://example.com/post-slug"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#003049]"
                  />
                </div>
              ) : null}

              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <DescriptionEditor />
              </div>

              {postType === "image" ? (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="image">
                    Image
                  </label>
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none file:mr-3 file:rounded-md file:border-0 file:bg-[#003049] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-[#00263a]"
                  />
                  {imagePreviews.length > 0 ? (
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {imagePreviews.map((src, idx) => (
                        <div
                          key={src}
                          className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                        >
                          <img
                            src={src}
                            alt={`Preview ${idx + 1}`}
                            className="h-24 w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              className="rounded-lg bg-[#003049] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00263a]"
            >
              Save Draft
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
