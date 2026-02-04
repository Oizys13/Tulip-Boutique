import React from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import OrdersTable from '@/components/admin/OrdersTable';

const AdminOrders = () => {
  const handleValidateOrder = (orderId: string) => {
    // This function is called after the order is successfully validated in Firebase
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-playfair font-semibold mb-2">Gestion des Commandes</h1>
          <p className="text-tulip-charcoal/70">
            Consultez, recherchez et validez les commandes des clients.
          </p>
        </div>
        
        <OrdersTable onValidateOrder={handleValidateOrder} />
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;
