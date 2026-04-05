import AdminSidebar from "../components/admin-sidebar";

const posts = [
  {
    title: "How to Scale a Content Team",
    category: "Business",
    type: "URL",
    status: "Published",
    date: "2026-03-20",
  },
  {
    title: "Top React Patterns in 2026",
    category: "Technology",
    type: "Image",
    status: "Draft",
    date: "2026-03-18",
  },
  {
    title: "Daily Fitness Habits",
    category: "Lifestyle",
    type: "URL",
    status: "Published",
    date: "2026-03-15",
  },
];

export default function PostListPage() {
  return (
    <div className="flex w-full flex-col lg:flex-row">
      <AdminSidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Post List</h2>
            <p className="mt-1 text-sm text-slate-500">Manage all created posts.</p>
          </div>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Title</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.title} className="border-t border-slate-200">
                    <td className="py-3 pr-4 font-medium text-slate-800">{post.title}</td>
                    <td className="py-3 pr-4 text-slate-600">{post.category}</td>
                    <td className="py-3 pr-4">{post.type}</td>
                    <td className="py-3 pr-4 text-slate-500">{post.date}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          post.status === "Published"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
