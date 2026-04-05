import AdminSidebar from "../../components/admin-sidebar";

export default function PasswordChangePage() {
  return (
    <div className="flex w-full flex-col lg:flex-row">
      <AdminSidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <h2 className="text-2xl font-semibold">Password Change</h2>
        <p className="mt-1 text-sm text-slate-500">Change your admin account password.</p>
      </main>
    </div>
  );
}
