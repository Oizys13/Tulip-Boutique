// src/components/admin/StatisticsPanel.tsx (or appropriate path)

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { TrendingUp, ShoppingBag, Users, DollarSign, Loader2 } from 'lucide-react'; // Added Loader2
import { db } from '@/lib/firebase'; // Adjust path if needed
import { collection, query, where, getDocs, Timestamp, orderBy } from 'firebase/firestore'; // Added Timestamp, orderBy, where
import { type Order as FullOrderType, type OrderItem } from './OrdersTable'; // Import structure from OrdersTable

// Define interfaces for processed data structures used by charts/cards
interface MonthlySales {
  month: string; // e.g., "Jan", "Fév"
  year: number;  // e.g., 2024
  sales: number;
}

interface CategorySales {
  name: string; // Category name
  value: number; // Total sales value for the category
}

interface SummaryStats {
    totalSales: number;
    orderCount: number;
    customerCount: number;
    // We'll skip dynamic trend calculation for simplicity
}

// Pie Chart Colors (can be customized)
const COLORS = ['#8884d8', '#83a6ed', '#8dd1e1', '#82ca9d', '#a4de6c', '#ffc658', '#ff7f0e'];

const StatisticsPanel = () => {
    // --- State ---
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [summaryStats, setSummaryStats] = useState<SummaryStats>({ totalSales: 0, orderCount: 0, customerCount: 0 });
    const [monthlySalesData, setMonthlySalesData] = useState<MonthlySales[]>([]);
    const [categorySalesData, setCategorySalesData] = useState<CategorySales[]>([]);
    // --- End State ---

    useEffect(() => {
        const fetchAndProcessStats = async () => {
            setLoading(true);
            setError(null);

            try {
                // --- Fetch relevant orders ---
                // Fetch orders considered "complete" for sales stats (e.g., paid or delivered)
                const relevantStatuses = ['paid', 'delivered'];
                const ordersRef = collection(db, 'orders');
                // Consider adding a date range filter here for performance on large datasets
                // e.g., where('createdAt', '>=', startDate), where('createdAt', '<=', endDate)
                const q = query(
                    ordersRef,
                    where('status', 'in', relevantStatuses),
                    orderBy('createdAt', 'desc') // Order by date
                );
                const querySnapshot = await getDocs(q);

                // --- Process Data ---
                let totalSales = 0;
                const orderCount = querySnapshot.size;
                const customerNames = new Set<string>();
                const monthlySales: { [key: string]: { sales: number, year: number, monthIndex: number } } = {}; // Key: YYYY-MM
                const categorySales: { [key: string]: number } = {}; // Key: categoryName

                // Get current date info for recent months calculation
                const now = new Date();
                const currentYear = now.getFullYear();
                const currentMonthIndex = now.getMonth(); // 0 = Jan, 11 = Dec

                querySnapshot.forEach((doc) => {
                    // Use FullOrderType for better type checking
                    const order = doc.data() as Omit<FullOrderType, 'id'>; // Assume data matches structure

                    // Ensure critical data exists
                    if (!order || typeof order.totalPrice !== 'number' || !order.items || !Array.isArray(order.items)) {
                        console.warn(`Skipping order ${doc.id} due to missing/invalid data.`);
                        return;
                    }

                    // 1. Summary Stats
                    totalSales += order.totalPrice; // Use grand total
                    if (order.customerName) {
                        customerNames.add(order.customerName);
                    }

                    // 2. Monthly Sales (using createdAt Timestamp)
                    let orderDate: Date | null = null;
                    if (order.createdAt && order.createdAt instanceof Timestamp) {
                        orderDate = order.createdAt.toDate();
                    } else if (typeof order.date === 'string') { // Fallback for older string dates
                       try { orderDate = new Date(order.date); } catch { /* ignore invalid date string */ }
                    }

                    if (orderDate && !isNaN(orderDate.getTime())) {
                         const year = orderDate.getFullYear();
                         const monthIndex = orderDate.getMonth(); // 0-11
                         const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`; // YYYY-MM format

                         if (!monthlySales[monthKey]) {
                             monthlySales[monthKey] = { sales: 0, year, monthIndex };
                         }
                         monthlySales[monthKey].sales += order.totalPrice;
                    }

                    // 3. Category Sales (Iterate through items)
                    order.items.forEach((item: OrderItem & { category?: string }) => { // Assume 'category' exists on item
                        // --- IMPORTANT: How to get category? ---
                        // Option A: Assume item has category property (item.category)
                        const category = item.category || 'Uncategorized'; // Default if missing
                        // Option B: Infer from item.productName (less reliable)
                        // const category = inferCategoryFromName(item.productName) || 'Uncategorized';

                        if (typeof item.price === 'number' && typeof item.quantity === 'number') {
                            const itemTotal = item.price * item.quantity;
                            categorySales[category] = (categorySales[category] || 0) + itemTotal;
                        }
                    });
                }); // End forEach doc

                // --- Format Data for Charts ---

                // Format Monthly Sales for Bar Chart (e.g., last 6 months)
                const monthNames = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"];
                const sortedMonthKeys = Object.keys(monthlySales).sort().slice(-6); // Get last 6 sorted keys (YYYY-MM)

                const formattedMonthlySales = sortedMonthKeys.map(key => {
                    const data = monthlySales[key];
                    return {
                        month: monthNames[data.monthIndex], // Get short month name
                        year: data.year,
                        sales: data.sales,
                    };
                });

                // Format Category Sales for Pie Chart
                const formattedCategorySales = Object.entries(categorySales)
                    .map(([name, value]) => ({ name, value }))
                    .sort((a, b) => b.value - a.value); // Sort descending by value


                // --- Update State ---
                setSummaryStats({
                    totalSales,
                    orderCount,
                    customerCount: customerNames.size
                });
                setMonthlySalesData(formattedMonthlySales);
                setCategorySalesData(formattedCategorySales);

            } catch (err: any) {
                console.error("Error fetching statistics:", err);
                setError(`Failed to load statistics: ${err.message}`);
            } finally {
                setLoading(false);
            }
        };

        fetchAndProcessStats();
    }, []); // Run only on mount

    // --- Render Logic ---

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="ml-2 text-muted-foreground">Loading statistics...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center text-red-500 bg-red-100 p-4 rounded-md">
                <p>Error loading statistics:</p>
                <p className="text-sm">{error}</p>
            </div>
        );
    }

    // Format numbers for display
    const formatCurrency = (value: number) => {
       return new Intl.NumberFormat('fr-DZ', { style: 'currency', currency: 'DZD', minimumFractionDigits: 0 }).format(value);
    }

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Sales</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(summaryStats.totalSales)}</div>
                        {/* Static text instead of percentage */}
                        <p className="text-xs text-muted-foreground">Total revenue generated</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Orders</CardTitle>
                        <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryStats.orderCount}</div>
                        <p className="text-xs text-muted-foreground">Total paid/delivered orders</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Customers</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryStats.customerCount}</div>
                        <p className="text-xs text-muted-foreground">Unique customer names found</p>
                    </CardContent>
                </Card>

                <Card> {/* Example: Average Order Value */}
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Order Value</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(summaryStats.orderCount > 0 ? summaryStats.totalSales / summaryStats.orderCount : 0)}
                        </div>
                        <p className="text-xs text-muted-foreground">Average per order</p>
                    </CardContent>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Sales Bar Chart */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>Monthly Sales (Last 6 Months)</CardTitle>
                    </CardHeader>
                    <CardContent className="h-80">
                        {monthlySalesData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={monthlySalesData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="month" fontSize={12} />
                                    <YAxis fontSize={12} tickFormatter={(value) => `${value / 1000}k`} />
                                    <Tooltip formatter={(value: number) => [formatCurrency(value), 'Sales']} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }}/>
                                    <Bar dataKey="sales" name="Sales (DA)" fill="#8884d8" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-center text-muted-foreground h-full flex items-center justify-center">No sales data available for the last 6 months.</p>
                        )}
                    </CardContent>
                </Card>

                {/* Category Sales Pie Chart */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>Sales by Category</CardTitle>
                    </CardHeader>
                    <CardContent className="h-80">
                        {categorySalesData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={categorySalesData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        // Label includes name and value (or percentage)
                                        label={({ name, value, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                        outerRadius={85}
                                        fill="#8884d8"
                                        dataKey="value" // Value here is total sales amount per category
                                        fontSize={10}
                                        paddingAngle={2}
                                    >
                                        {categorySalesData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value: number, name: string) => [formatCurrency(value), name]} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }}/>
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                             <p className="text-center text-muted-foreground h-full flex items-center justify-center">No category sales data available.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default StatisticsPanel;