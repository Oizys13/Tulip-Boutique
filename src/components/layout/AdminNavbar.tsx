import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

const AdminNavbar = () => {
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  return (
    <nav className="bg-white shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link to="/admin/products" className="text-xl font-playfair font-semibold text-tulip-charcoal">
            Admin Panel
          </Link>
          
          <div className="flex items-center gap-4">
            <Link to="/admin/products">
              <Button variant="ghost" className="text-tulip-charcoal">
                Produits
              </Button>
            </Link>
            <Link to="/admin/orders">
              <Button variant="ghost" className="text-tulip-charcoal">
                Commandes
              </Button>
            </Link>
            <Button
              variant="outline"
              className="border-tulip-blush text-tulip-charcoal hover:bg-tulip-blush/20"
              onClick={handleLogout}
            >
              Déconnexion
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar; 