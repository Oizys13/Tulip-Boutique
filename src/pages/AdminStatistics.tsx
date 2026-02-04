
import React from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import StatisticsPanel from '@/components/admin/StatisticsPanel';

const AdminStatistics = () => {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-playfair font-semibold mb-2">Statistiques</h1>
          <p className="text-tulip-charcoal/70">
            Explorez les données de vente et les performances du magasin.
          </p>
        </div>
        
        <StatisticsPanel />
      </div>
    </AdminLayout>
  );
};

export default AdminStatistics;
