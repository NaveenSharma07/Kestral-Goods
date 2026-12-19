import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap transition-colors ${
      isActive
        ? 'bg-[#111827] text-white'
        : 'text-[#525B69] hover:text-[#111827] hover:bg-[#ECEFF3]'
    }`;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
        <div>
          <h1 className="font-display text-3xl text-[#111827]">Admin console</h1>
          <p className="mt-1 text-sm text-[#525B69]">
            Monitor revenue, manage inventory, fulfill orders, and oversee accounts.
          </p>
        </div>
        <nav aria-label="Admin sections" className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <NavLink to="/admin" end className={tabClass}>Dashboard</NavLink>
          <NavLink to="/admin/products" className={tabClass}>Products</NavLink>
          <NavLink to="/admin/orders" className={tabClass}>Orders</NavLink>
          <NavLink to="/admin/users" className={tabClass}>Users</NavLink>
        </nav>
      </div>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}
