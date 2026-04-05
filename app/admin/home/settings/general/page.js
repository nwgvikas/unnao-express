import AdminSidebar from "../../components/admin-sidebar";

export default function GeneralSettingPage() {
  return (
    <div className="flex w-full flex-col lg:flex-row">
      <AdminSidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <h2 className="text-2xl font-semibold">General Setting</h2>
        <p className="mt-1 text-sm text-slate-500">Configure site-wide settings.</p>
      </main>
    </div>
  );
}
