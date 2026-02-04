// src/components/admin/OrdersTable.tsx

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
// Import getDoc to fetch product data
import { CheckCircle, Search, FilterX, CreditCard, Truck, Info, XCircle, Loader2 } from 'lucide-react'; // Added Loader2
import { db } from '@/lib/firebase';
import { collection, query, getDocs, updateDoc, doc, orderBy, Timestamp, getDoc } from 'firebase/firestore';
import OrderDetailsModal from './OrderDetailsModal'; // Import the modal component
import { toast } from 'sonner'; // Assuming you are using sonner for toasts

// --- Define OrderItem Structure (matching Firestore) ---
export interface OrderItem {
    productId: string;
    productName: string;
    size: string;
    color: string;
    quantity: number;
    price: number; // Unit price
}

// --- Define AddressObject Structure (matching Firestore) ---
export interface AddressObject {
    commune: string;
    wilaya: string;
    daira?: string;
    commune_ascii?: string;
    wilaya_ascii?: string;
    daira_ascii?: string;
    wilaya_code?: string;
}

// --- Order interface (ensure it covers both data structures) ---
export interface Order {
    id: string; // Firestore document ID
    orderId?: string; // Optional: Specific order ID if generated separately
    customerName: string;
    date: string | Timestamp; // Use the primary timestamp field (createdAt or serverTimestamp)
    address: string | AddressObject | null; // Allow null
    phoneNumber: string;
    items: OrderItem[];
    productsTotal?: number;
    paymentMethod?: 'On delivery' | 'CCP' | 'BaridiMob' | string;
    deliveryMethod?: 'home' | 'desk' | string;
    deliveryFee?: number;
    totalPrice: number;
    status: 'pending' | 'validated' | 'paid' | 'delivered' | 'rejected';
    originalStatus?: string; // Store the raw status from Firestore if needed
    createdAt?: Timestamp | string; // Keep original timestamp/string if needed for display/debug
    serverTimestamp?: Timestamp; // Keep original server timestamp if needed
}
// --- End Order interface ---


// Helper to format address (handles string, object, null/undefined)
const formatAddress = (addressData: string | AddressObject | undefined | null): string => {
    if (!addressData) return 'No Address Provided';
    if (typeof addressData === 'string') return addressData; // Handle old format
    if (typeof addressData === 'object' && addressData !== null) {
        // Prefer ascii names if available, fallback to regular names
        const commune = addressData.commune_ascii || addressData.commune;
        const daira = addressData.daira_ascii || addressData.daira;
        const wilaya = addressData.wilaya_ascii || addressData.wilaya;
        // Join the parts that exist
        const parts = [commune, daira, wilaya].filter(Boolean); // Filter out null/undefined/empty strings
        return parts.length > 0 ? parts.join(', ') : 'Address details missing';
    }
    return 'Invalid Address Data';
};

// Helper to format date (handles Timestamp, ISO string, null/undefined)
const formatDate = (dateInput: string | Timestamp | undefined | null): string => {
    if (!dateInput) return 'No Date';
    try {
        let date: Date;
        if (dateInput instanceof Timestamp) {
            date = dateInput.toDate();
        } else if (typeof dateInput === 'string') {
            date = new Date(dateInput); // Attempt to parse string
        } else {
            return 'Invalid Date Type';
        }
        // Check if date is valid after conversion/parsing
        if (isNaN(date.getTime())) {
            console.warn("Could not parse date:", dateInput);
            return typeof dateInput === 'string' ? dateInput : 'Invalid Date'; // Show original string if parsing failed
        }
        // Format valid date
        return date.toLocaleDateString('fr-DZ', { // Use French Algeria locale for DD/MM/YYYY
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } catch (error) {
        console.error("Error formatting date:", dateInput, error);
        return 'Date Error';
    }
};

// Helper to get status badge styling
const getStatusBadge = (status: Order['status'] | undefined) => {
    switch (status) {
        case 'pending': return <Badge variant="outline" className="border-amber-500 text-amber-700 bg-amber-50 font-medium">Pending</Badge>;
        case 'validated': return <Badge variant="outline" className="border-emerald-500 text-emerald-700 bg-emerald-50 font-medium">Validated</Badge>;
        case 'paid': return <Badge variant="outline" className="border-blue-500 text-blue-700 bg-blue-50 font-medium">Paid</Badge>;
        case 'delivered': return <Badge variant="outline" className="border-sky-500 text-sky-700 bg-sky-50 font-medium">Delivered</Badge>;
        case 'rejected': return <Badge variant="destructive" className="bg-red-100 text-red-800 border-red-300 font-medium">Rejected</Badge>;
        default: console.warn("Unknown status encountered in getStatusBadge:", status); return <Badge variant="secondary">Unknown</Badge>;
    }
};


// --- Component ---
const OrdersTable = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all'); // Default to 'all'
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<Order | null>(null);

    useEffect(() => {
        const fetchOrders = async () => {
            setLoading(true);
            setError(null);
            try {
                const ordersRef = collection(db, 'orders');
                // --- FIX: Order by 'createdAt' which exists on both order types ---
                // Firestore can compare Timestamps and ISO strings reasonably well for ordering.
                // Using serverTimestamp is generally preferred for accuracy if available on all docs.
                const q = query(ordersRef, orderBy('createdAt', 'desc'));
                const querySnapshot = await getDocs(q);

                const ordersData = querySnapshot.docs.map(doc => {
                    const data = doc.data();

                    // Status mapping logic
                    const firestoreStatus = data.status;
                    let internalStatus: Order['status'];
                    // Map Firestore status strings to internal status keys
                    if (firestoreStatus === 'Non Confirmé') internalStatus = 'pending';
                    else if (firestoreStatus === 'validated') internalStatus = 'validated';
                    else if (firestoreStatus === 'paid') internalStatus = 'paid';
                    else if (firestoreStatus === 'delivered') internalStatus = 'delivered';
                    else if (firestoreStatus === 'rejected') internalStatus = 'rejected';
                    else {
                        console.warn(`Unknown Firestore status "${firestoreStatus}" for order ${doc.id}, defaulting to pending.`);
                        internalStatus = 'pending'; // Default for unknown statuses
                    }

                    // Date handling: Prioritize serverTimestamp if it exists, otherwise use createdAt
                    // This determines the primary 'date' field for display and potential further logic
                    let primaryDateField: string | Timestamp = data.serverTimestamp || data.createdAt || 'No Date Provided';


                    // Construct the Order object for local state
                    return {
                        id: doc.id, // Document ID
                        orderId: data.orderId, // Optional field
                        customerName: data.customerName || 'N/A',
                        date: primaryDateField, // Use the determined primary date field
                        address: data.address || null, // Default to null if missing
                        phoneNumber: data.phoneNumber || 'N/A',
                        items: Array.isArray(data.items) ? data.items : [], // Ensure items is always an array
                        productsTotal: typeof data.productsTotal === 'number' ? data.productsTotal : undefined,
                        paymentMethod: data.paymentMethod || 'N/A',
                        deliveryMethod: data.deliveryMethod || 'N/A',
                        deliveryFee: typeof data.deliveryFee === 'number' ? data.deliveryFee : 0,
                        totalPrice: typeof data.totalPrice === 'number' ? data.totalPrice : 0, // Ensure totalPrice is a number
                        status: internalStatus,
                        originalStatus: firestoreStatus, // Store original status if needed
                        createdAt: data.createdAt, // Keep original values if needed elsewhere
                        serverTimestamp: data.serverTimestamp, // Keep original values if needed elsewhere
                    } as Order; // Assert type carefully
                });

                setOrders(ordersData);
            } catch (err: any) {
                console.error('Error fetching orders:', err);
                setError(`Failed to load orders: ${err.message || 'Unknown error'}`);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []); // Fetch orders on component mount

    // Filtered orders logic
    const filteredOrders = orders.filter(order => {
        const lowerCaseSearchQuery = searchQuery.toLowerCase();
        // Check if search query matches relevant fields
        const itemMatch = order.items?.some(item =>
            item.productName?.toLowerCase().includes(lowerCaseSearchQuery)
        );
        const matchesSearch =
            (order.customerName?.toLowerCase().includes(lowerCaseSearchQuery) ?? false) ||
            (order.id?.toLowerCase().includes(lowerCaseSearchQuery) ?? false) || // Search by doc ID
            (order.orderId?.toLowerCase().includes(lowerCaseSearchQuery) ?? false) || // Search by orderId field
            (order.phoneNumber?.includes(searchQuery) ?? false) || // Search by phone number
            (formatAddress(order.address)?.toLowerCase().includes(lowerCaseSearchQuery) ?? false) ||
            (itemMatch ?? false); // Include item search result

        // Check if status matches filter (or if filter is 'all')
        const matchesStatus = statusFilter === 'all' ? true : (order.status === statusFilter);

        return matchesSearch && matchesStatus;
    });


    // Reset filters
    const resetFilters = () => {
        setSearchQuery('');
        setStatusFilter('all'); // Reset status filter to 'all'
    };

    // Handle status updates
    const handleUpdateStatus = async (order: Order, nextStatus: Order['status']) => {
        // Prevent rejection if status is 'paid' or 'delivered'
        if (nextStatus === 'rejected' && (order.status === 'paid' || order.status === 'delivered')) {
            toast.error(`Cannot reject an order that is already Paid or Delivered.`);
            return;
        }


        // Map internal status back to Firestore status string
        let firestoreStatusString: string;
        switch (nextStatus) {
            case 'pending': firestoreStatusString = 'Non Confirmé'; break;
            case 'validated': firestoreStatusString = 'validated'; break;
            case 'paid': firestoreStatusString = 'paid'; break;
            case 'delivered': firestoreStatusString = 'delivered'; break;
            case 'rejected': firestoreStatusString = 'rejected'; break;
            default:
                console.error(`Cannot map unknown next status: ${nextStatus}`);
                setError(`Invalid status transition for order #${order.id}`);
                return; // Prevent update with unknown status
        }

        const updateData: { status: string } = { status: firestoreStatusString };

        // Confirmation for rejection
        if (nextStatus === 'rejected') {
            if (!window.confirm(`Are you sure you want to reject order #${order.id.substring(0, 8)}? This will also restore product stock.`)) {
                return; // Abort if user cancels
            }
        }

        try {
            // --- Stock Restoration for Rejected Orders ---
            if (nextStatus === 'rejected') {
                // Iterate through each item in the rejected order
                for (const item of order.items) {
                    const productRef = doc(db, 'products', item.productId);
                    const productSnap = await getDoc(productRef);

                    if (productSnap.exists()) {
                        const currentStock = productSnap.data().stock || 0; // Get current stock, default to 0 if missing
                        const quantityToRestore = item.quantity || 0; // Get quantity to restore, default to 0

                        // Calculate new stock
                        const newStock = currentStock + quantityToRestore;

                        // Update product stock in Firestore
                        await updateDoc(productRef, {
                            stock: newStock
                        });
                        console.log(`Restored ${quantityToRestore} units to product ${item.productId}. New stock: ${newStock}`);
                    } else {
                        console.warn(`Product ${item.productId} not found for stock restoration.`);
                        // Optionally handle this error more prominently
                    }
                }
                toast.success(`Stock restored for rejected order #${order.id.substring(0, 8)}.`);
            }
            // --- End Stock Restoration ---


            const orderRef = doc(db, 'orders', order.id);
            await updateDoc(orderRef, updateData);

            // Update local state *after* successful Firestore update
            setOrders(currentOrders =>
                currentOrders.map(o =>
                    o.id === order.id ? { ...o, status: nextStatus, originalStatus: firestoreStatusString } : o
                )
            );
            setError(null); // Clear previous errors on success
            toast.success(`Order #${order.id.substring(0, 8)} status updated to ${nextStatus}.`); // Success feedback

        } catch (err: any) {
            console.error(`Failed to update order #${order.id} or restore stock:`, err);
            setError(`Failed to update order #${order.id}: ${err.message}`);
            toast.error(`Failed to update order #${order.id.substring(0, 8)}. ${err.message}`);

            // Note: Reverting stock changes on partial failure is complex.
            // For simplicity here, we log the error and rely on manual correction if stock update failed after status update.
        }
    };

    // Modal Handlers
    const handleViewDetails = (order: Order) => {
        setSelectedOrderForDetails(order);
        setIsDetailsModalOpen(true);
    };
    const handleCloseDetailsModal = () => {
        setIsDetailsModalOpen(false);
        setSelectedOrderForDetails(null); // Clear selected order on close
    };

    // Loading State
    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                <span className="ml-2 text-gray-500">Loading orders...</span>
            </div>
        );
    }

    // Error State (only if loading finished and still no orders)
    if (error && orders.length === 0) {
        return (
            <div className="text-center py-10 px-4 bg-red-50 border border-red-200 rounded-md">
                <XCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
                <p className="font-semibold text-red-700">Error Loading Orders</p>
                <p className="text-red-600 text-sm mb-4">{error}</p>
                <Button onClick={() => window.location.reload()} variant="destructive" size="sm">
                    Reload Page
                </Button>
            </div>
        );
    }

    // --- JSX Return ---
    return (
        <div className="space-y-6 relative">
            {/* Filter Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-white rounded-md shadow-sm border border-gray-200">
                {/* Search Input */}
                <div className="relative flex-grow md:flex-grow-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                    <Input
                        placeholder="Search name, ID, phone, address..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 w-full md:w-72 border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" // Added focus styles
                    />
                </div>
                {/* Status Filter & Reset */}
                <div className="flex flex-col sm:flex-row gap-4 items-center flex-shrink-0 w-full sm:w-auto">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-full sm:w-48 border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500">
                            <SelectValue placeholder="Filter by Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="validated">Validated</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button
                        variant="outline"
                        className="w-full sm:w-auto border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-50" // Added disabled style
                        onClick={resetFilters}
                        disabled={!searchQuery && statusFilter === 'all'} // Disable if no filters applied
                    >
                        <FilterX size={16} className="mr-2" />
                        Reset
                    </Button>
                </div>
            </div>

            {/* Error display (for non-critical errors after initial load) */}
            {error && orders.length > 0 && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm mb-4" role="alert">
                    <strong className="font-bold">Update Error:</strong>
                    <span className="block sm:inline"> {error}</span>
                </div>
            )}

            {/* --- Orders Table --- */}
            <div className="bg-white rounded-md shadow-sm overflow-x-auto border border-gray-200">
                <Table>
                    <TableHeader className="bg-gray-50">
                        <TableRow>
                            <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</TableHead>
                            <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</TableHead>
                            <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</TableHead>
                            <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Address</TableHead> {/* Min width for address */}
                            <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</TableHead>
                            <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</TableHead>
                            <TableHead className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[250px]">Actions</TableHead> {/* Min width for actions */}
                        </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-gray-200">
                        {filteredOrders.length > 0 ? (
                            filteredOrders.map((order) => (
                                <TableRow key={order.id} className="hover:bg-gray-50 transition-colors duration-150">
                                    {/* Display Order ID */}
                                    <TableCell className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                                        <span title={order.orderId || order.id}>#{(order.orderId || order.id).substring(0, 8)}</span>
                                    </TableCell>
                                    {/* Display Client Name & Phone */}
                                    <TableCell className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                                        <div>{order.customerName}</div>
                                        <div className="text-xs text-gray-500">{order.phoneNumber}</div>
                                    </TableCell>
                                    {/* Display Formatted Date */}
                                    <TableCell className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{formatDate(order.date)}</TableCell>
                                    {/* Display Formatted Address */}
                                    <TableCell className="px-4 py-3 max-w-xs text-sm text-gray-500" title={formatAddress(order.address)}>
                                        <div className="truncate">{formatAddress(order.address)}</div> {/* Truncate long addresses */}
                                    </TableCell>
                                    {/* Display Grand Total */}
                                    <TableCell className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 font-medium">{order.totalPrice?.toFixed(2)} DA</TableCell>
                                    {/* Display Status Badge */}
                                    <TableCell className="px-4 py-3 whitespace-nowrap text-sm">{getStatusBadge(order.status)}</TableCell>
                                    {/* Actions Cell */}
                                    <TableCell className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                                        <div className="flex justify-end items-center gap-2 flex-wrap"> {/* Allow wrapping on small screens */}
                                            {/* View Details Button */}
                                            <Button variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-100 px-2.5 py-1 text-xs" onClick={() => handleViewDetails(order)}>
                                                <Info size={14} className="mr-1" /> Details
                                            </Button>
                                            {/* Conditional Action Buttons based on status */}

                                            {/* Reject Button (Visible for pending, validated, paid) */}
                                            {['pending', 'validated', 'paid'].includes(order.status) && (
                                                <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 text-xs" onClick={() => handleUpdateStatus(order, 'rejected')}>
                                                    <XCircle size={14} className="mr-1" /> Reject
                                                </Button>
                                            )}

                                            {/* Validate Button (Only for pending) */}
                                            {order.status === 'pending' && (
                                                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs" onClick={() => handleUpdateStatus(order, 'validated')}>
                                                    <CheckCircle size={14} className="mr-1" /> Validate
                                                </Button>
                                            )}
                                            {/* Mark Paid Button (Only for validated) */}
                                            {order.status === 'validated' && (
                                                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 text-xs" onClick={() => handleUpdateStatus(order, 'paid')}>
                                                    <CreditCard size={14} className="mr-1" /> Mark Paid
                                                </Button>
                                            )}
                                            {/* Mark Delivered Button (Only for paid) */}
                                            {order.status === 'paid' && (
                                                <Button size="sm" className="bg-sky-600 hover:bg-sky-700 text-white px-2.5 py-1 text-xs" onClick={() => handleUpdateStatus(order, 'delivered')}>
                                                    <Truck size={14} className="mr-1" /> Mark Delivered
                                                </Button>
                                            )}
                                            {/* Display text for completed/rejected statuses */}
                                            {order.status === 'delivered' && (<span className="text-xs text-emerald-600 italic px-2.5 py-1 font-medium">Completed</span>)}
                                            {order.status === 'rejected' && (<span className="text-xs text-red-600 italic px-2.5 py-1 font-medium">Rejected</span>)}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            // Display when no orders match filters or no orders exist
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-10 text-gray-500">
                                    {orders.length === 0 ? 'No orders have been placed yet.' : 'No orders match the current filters.'}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            {/* --- End Orders Table --- */}

            {/* --- Render the Modal Conditionally --- */}
            {/* Ensure selectedOrderForDetails is not null before rendering */}
            {selectedOrderForDetails && (
                <OrderDetailsModal
                    isOpen={isDetailsModalOpen}
                    onClose={handleCloseDetailsModal}
                    order={selectedOrderForDetails} // Pass the selected order
                    formatAddress={formatAddress}
                    formatDate={formatDate}
                    getStatusBadge={getStatusBadge}
                />
            )}
            {/* --- End Modal Render --- */}

        </div>
    );
};

export default OrdersTable;
