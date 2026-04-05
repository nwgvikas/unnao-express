import AdminSidebar from "./components/admin-sidebar";

const quickStats = [
  { label: "Total Orders", value: "1,284", delta: "+12.4%" },
  { label: "Active Users", value: "892", delta: "+4.8%" },
  { label: "Revenue", value: "Rs 4.92L", delta: "+9.1%" },
  { label: "Pending Tickets", value: "27", delta: "-3.2%" },
];

const recentOrders = [
  { id: "#ORD-2091", customer: "Rohit Sharma", amount: "Rs 2,450", status: "Paid" },
  { id: "#ORD-2090", customer: "Asha Kumari", amount: "Rs 1,150", status: "Processing" },
  { id: "#ORD-2089", customer: "Imran Ali", amount: "Rs 3,620", status: "Paid" },
  { id: "#ORD-2088", customer: "Neha Singh", amount: "Rs 860", status: "Pending" },
];

export default function Home() {
  return (
    <div className="flex w-full flex-col lg:flex-row">
      <AdminSidebar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Welcome back, Admin</h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor growth, orders, and user activity from one place.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg bg-[#003049] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00263a]"
          >
            + Create Report
          </button>
        </header>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {quickStats.map((stat) => (
              <article key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="mt-2 text-2xl font-semibold">{stat.value}</p>
                <p className="mt-1 text-xs text-emerald-600">{stat.delta} this week</p>
              </article>
            ))}
          </section>

          <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-medium">Recent Orders</h3>
                <button type="button" className="text-sm text-[#003049] hover:text-[#00263a]">
                  View all
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Order</th>
                      <th className="py-2 pr-4 font-medium">Customer</th>
                      <th className="py-2 pr-4 font-medium">Amount</th>
                      <th className="py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="border-t border-slate-200">
                        <td className="py-3 pr-4 font-medium text-slate-800">{order.id}</td>
                        <td className="py-3 pr-4">{order.customer}</td>
                        <td className="py-3 pr-4">{order.amount}</td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              order.status === "Paid"
                                ? "bg-emerald-100 text-emerald-700"
                                : order.status === "Processing"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-medium">Team Activity</h3>
              <ul className="mt-4 space-y-4 text-sm">
                <li className="rounded-lg bg-slate-100 p-3">
                  <p className="text-slate-700">Aman updated pricing settings.</p>
                  <p className="mt-1 text-xs text-slate-500">10 mins ago</p>
                </li>
                <li className="rounded-lg bg-slate-100 p-3">
                  <p className="text-slate-700">Pooja approved 14 new users.</p>
                  <p className="mt-1 text-xs text-slate-500">32 mins ago</p>
                </li>
                <li className="rounded-lg bg-slate-100 p-3">
                  <p className="text-slate-700">Night backup completed successfully.</p>
                  <p className="mt-1 text-xs text-slate-500">1 hour ago</p>
                </li>
              </ul>
            </article>
          </section>
      </main>
    </div>
  );
}