

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout'; 
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingBag, Package, Users, AlertCircle, Loader2 } from 'lucide-react';

import { type Order, type OrderItem } from '@/components/admin/OrdersTable'; 

import { type Product } from '@/components/customer/ProductCard'; 
import { db } from '@/lib/firebase';
import { collection, query, getDocs, where, orderBy, limit, Timestamp } from 'firebase/firestore';

// Interface for dashboard summary data
interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  totalProducts: number;
  outOfStockProducts: number;
  totalClients: number;
}

// Helper function to format date (similar to OrdersTable)
const formatDate = (dateInput: string | Timestamp | undefined | null): string => {
  if (!dateInput) return 'No Date';
  try {
    let date: Date;
    if (dateInput instanceof Timestamp) date = dateInput.toDate();
    else if (typeof dateInput === 'string') date = new Date(dateInput);
    else return 'Invalid Date Type';
    if (isNaN(date.getTime())) { console.warn("Could not parse date:", dateInput); return typeof dateInput === 'string' ? dateInput : 'Invalid Date'; }
    return date.toLocaleDateString('fr-DZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch (error) { console.error("Error formatting date:", dateInput, error); return 'Date Error'; }
};
// Helper function for Status Badge (inline version)
const getStatusDisplay = (status: Order['status'] | string | undefined) => {
  let text = 'Unknown';
  let className = 'bg-gray-100 text-gray-800'; // Default

  // Handle internal status mapping first
  let displayStatus = status;
  if (status === 'Non Confirmé') {
    displayStatus = 'pending';
  }

  switch (displayStatus) {
    case 'pending':
      text = 'Pending'; // Or 'En attente'
      className = 'bg-amber-100 text-amber-800';
      break;
    case 'validated':
      text = 'Validated'; // Or 'Validée'
      className = 'bg-emerald-100 text-emerald-800';
      break;
    case 'paid':
      text = 'Paid'; // Or 'Payée'
      className = 'bg-blue-100 text-blue-800';
      break;
    case 'delivered':
      text = 'Delivered'; // Or 'Livrée'
      className = 'bg-sky-100 text-sky-800';
      break;
  }
  return <span className={`inline-block px-2 py-1 rounded-full text-xs ${className}`}>{text}</span>;
};


const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    pendingOrders: 0,
    totalProducts: 0,
    outOfStockProducts: 0,
    totalClients: 0,
  });
  // Use the full Order type for recentOrders state
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch Orders (recent and counts)
        const ordersRef = collection(db, 'orders');
        // Query for recent orders (e.g., last 5)
        const recentOrdersQuery = query(ordersRef, orderBy('createdAt', 'desc'), limit(10));
        // Query for all orders (for counts) - Consider limiting this if collection is huge
        const allOrdersQuery = query(ordersRef);

        // Fetch Products (for counts)
        const productsRef = collection(db, 'products');
        const allProductsQuery = query(productsRef);

        // Execute fetches concurrently
        const [recentOrdersSnap, allOrdersSnap, allProductsSnap] = await Promise.all([
          getDocs(recentOrdersQuery),
          getDocs(allOrdersQuery),
          getDocs(allProductsQuery),
        ]);


        // --- Process Order Data ---
        let pendingCount = 0;
        const customerNames = new Set<string>();
        const processedRecentOrders: Order[] = [];

        allOrdersSnap.forEach((doc) => {
          const data = doc.data();
          // Basic validation
          if (!data || !data.status) return;

          // Count pending based on Firestore value or mapped value
          if (data.status === 'Non Confirmé' || data.status === 'pending') {
            pendingCount++;
          }
          if (data.customerName) {
            customerNames.add(data.customerName);
          }
        });

        // Process the limited recent orders specifically for the table display
        recentOrdersSnap.forEach((doc) => {

          const data = doc.data();

          const firestoreStatus = data.status;
          let internalStatus: Order['status'];

          if (firestoreStatus === 'Non Confirmé') internalStatus = 'pending';
          else if (['validated', 'paid', 'delivered'].includes(firestoreStatus)) internalStatus = firestoreStatus as Order['status'];
          else internalStatus = 'pending'; // Default

          let orderDate: string | Timestamp = 'N/A';
          if (data.createdAt && typeof data.createdAt === 'string') {
            orderDate = data.createdAt; // Assign the string directly
          } else if (data.createdAt && data.createdAt instanceof Timestamp) {
            orderDate = data.createdAt;
          } else if (data.serverTimestamp && data.serverTimestamp instanceof Timestamp) {
            orderDate = data.serverTimestamp;
          }
          else {
          }
          
          const timestampField = data.createdAt || data.serverTimestamp; // Prioritize createdAt
          if (timestampField && timestampField instanceof Timestamp) orderDate = timestampField;
          else if (typeof data.date === 'string') orderDate = data.date;

          // Map to the full Order type structure
          processedRecentOrders.push({
            id: doc.id, // Use Firestore doc ID
            orderId: data.orderId || doc.id, // Use specific orderId if present
            customerName: data.customerName || 'N/A',
            date: orderDate,
            address: data.address, // Keep original structure
            phoneNumber: data.phoneNumber || 'N/A',
            items: Array.isArray(data.items) ? data.items : [], // Ensure items is array
            productsTotal: typeof data.productsTotal === 'number' ? data.productsTotal : undefined,
            deliveryMethod: data.deliveryMethod,
            deliveryFee: typeof data.deliveryFee === 'number' ? data.deliveryFee : 0,
            totalPrice: typeof data.totalPrice === 'number' ? data.totalPrice : 0,
            status: internalStatus, // Use mapped status
            originalStatus: firestoreStatus,
            createdAt: data.createdAt,
          });
        });


        // --- Process Product Data ---
        let outOfStockCount = 0;
        allProductsSnap.forEach((doc) => {
          const data = doc.data() as Partial<Product>; // Use partial type
          // Check if availableSizes exists and is empty
          if (!data.availableSizes || data.availableSizes.length === 0) {
            outOfStockCount++;
          }
        });

        // --- Update State ---
        setStats({
          totalOrders: allOrdersSnap.size,
          pendingOrders: pendingCount,
          totalProducts: allProductsSnap.size,
          outOfStockProducts: outOfStockCount,
          totalClients: customerNames.size,
        });
        setRecentOrders(processedRecentOrders);

      } catch (err: any) {
        console.error("Error fetching dashboard data:", err);
        setError(`Failed to load dashboard data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []); // Fetch only on mount

  // --- Render Logic ---

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="ml-2 text-muted-foreground">Loading dashboard...</p>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="text-center text-red-500 bg-red-100 p-4 rounded-md">
          <p>Error loading dashboard:</p>
          <p className="text-sm">{error}</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-playfair font-semibold">Dashboard</h1>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Orders Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Orders</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalOrders}</div>
              <p className="text-xs text-muted-foreground">
                {stats.pendingOrders} pending
              </p>
            </CardContent>
          </Card>

          {/* Products Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProducts}</div>
              <p className="text-xs text-muted-foreground">
                {stats.outOfStockProducts} out of stock {/* Based on availableSizes check */}
              </p>
            </CardContent>
          </Card>

          {/* Clients Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalClients}</div>
              <p className="text-xs text-muted-foreground">Unique customers found</p>
            </CardContent>
          </Card>

          {/* To Do Card (Pending Orders) */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending Actions</CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingOrders}</div>
              <p className="text-xs text-muted-foreground">Orders awaiting validation</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders Table */}
        <div className="space-y-4">
          <h2 className="text-xl font-playfair font-medium">Recent Orders</h2>

          <div className="bg-white rounded-md shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-tulip-charcoal/70">
                <tr>
                  <th className="py-3 px-4 text-left">ID</th>
                  <th className="py-3 px-4 text-left">Client</th>
                  <th className="py-3 px-4 text-left">Date</th>
                  <th className="py-3 px-4 text-left">Total</th>
                  <th className="py-3 px-4 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.length > 0 ? (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      {/* Use orderId if available, fallback to doc ID */}
                      <td className="py-3 px-4 font-medium">#{(order.orderId || order.id).substring(0, 8)}</td>
                      <td className="py-3 px-4">{order.customerName}</td>
                      <td className="py-3 px-4">{formatDate(order.date)}</td>
                      {/* Display grand total */}
                      <td className="py-3 px-4">{order.totalPrice.toFixed(2)} DA</td>
                      <td className="py-3 px-4">
                        {getStatusDisplay(order.status)} {/* Use helper for badge */}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-gray-500 italic">No recent orders found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;