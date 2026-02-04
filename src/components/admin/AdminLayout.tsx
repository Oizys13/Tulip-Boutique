import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  List, 
  BarChart, 
  LogOut, 
  Menu, 
  X 
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext'; // 👈 import useAuth

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const location = useLocation();
  const { logout } = useAuth(); // 👈 use logout from context

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleLogout = async () => {
    try {
      await logout(); // 👈 call context logout
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/admin/dashboard' },
    { icon: ShoppingBag, label: 'Products', href: '/admin/products' },
    { icon: List, label: 'Orders', href: '/admin/orders' },
    { icon: BarChart, label: 'Statistics', href: '/admin/statistics' },
    { icon: ShoppingBag, label: 'New Arrival Picture', href: '/admin/new-arrival-picture' },
  ];

  return (
    <div className="flex h-screen bg-tulip-blush/10">
      {/* Sidebar */}
      <div className={`md:flex flex-col w-64 bg-white shadow-md fixed inset-y-0 left-0 transform transition-transform duration-300 ease-in-out z-10 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}>
        <div className="p-4 border-b border-tulip-blush">
          <div className="flex justify-between items-center">
            <Link to="/" className="text-xl font-playfair font-semibold text-tulip-charcoal">
              Tulip Wear
            </Link>
            <button onClick={toggleSidebar} className="md:hidden text-tulip-charcoal">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-grow py-6 px-4 overflow-y-auto">
          <nav className="space-y-2">
            {navItems.map((item) => (
              <Link 
                key={item.href} 
                to={item.href}
                className={`flex items-center p-3 rounded-md transition-colors hover:bg-tulip-blush/10 ${
                  location.pathname === item.href 
                    ? 'bg-tulip-blush/20 text-tulip-charcoal font-medium' 
                    : 'text-tulip-charcoal/80'
                }`}
              >
                <item.icon size={20} className="mr-3" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-tulip-blush">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-tulip-charcoal/80 hover:text-tulip-charcoal hover:bg-tulip-blush/10"
            onClick={handleLogout}
          >
            <LogOut size={20} className="mr-3" />
            Logout
          </Button>
        </div>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-0 md:hidden"
          onClick={toggleSidebar}
        ></div>
      )}

      {/* Main content */}
      <div className="flex-1 md:ml-64">
        <header className="bg-white shadow-sm py-2 px-4">
          <div className="flex justify-between items-center">
            <button onClick={toggleSidebar} className="md:hidden p-2 text-tulip-charcoal">
              <Menu size={24} />
            </button>
            <div className="ml-auto text-sm text-tulip-charcoal/70">
              Admin
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
