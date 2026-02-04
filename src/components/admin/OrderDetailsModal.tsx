// src/components/admin/OrderDetailsModal.tsx

import React from 'react';
// Import Order and AddressObject definitions from OrdersTable or a shared file
import { Order, OrderItem, AddressObject } from './OrdersTable';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';

// Helper to safely format numbers
const safeFixed = (value?: number, digits: number = 2) =>
    typeof value === 'number' ? value.toFixed(digits) : '0.00';

// Props interface expects the updated Order type
interface OrderDetailsModalProps {
    order: Order | null;
    isOpen: boolean;
    onClose: () => void;
    formatAddress: (address: string | AddressObject | null | undefined) => string;
    formatDate: (date: string | Timestamp | null | undefined) => string;
    getStatusBadge: (status: Order['status'] | undefined) => React.ReactNode;
}

const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
    order,
    isOpen,
    onClose,
    formatAddress,
    formatDate,
    getStatusBadge
}) => {
    if (!isOpen || !order) {
        return null;
    }

    // Check if items array exists and has items
    const hasItems = Array.isArray(order.items) && order.items.length > 0;

    // Format delivery method for display
    const displayDeliveryMethod = (method?: string) => {
        if (method === 'home') return 'Home Delivery';
        if (method === 'desk') return 'Desk Delivery (Stop Desk)';
        return method || 'N/A';
    }

    return (
        // Modal Overlay
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 transition-opacity duration-300 ease-in-out"
            onClick={onClose}
        >
            {/* Modal Content */}
            <div
                className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl transition-transform duration-300 ease-in-out scale-95 opacity-0 animate-modal-scale-in"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <Button variant="ghost" size="icon" className="absolute top-3 right-3 text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close modal">
                    <X size={20} />
                </Button>

                {/* Header */}
                <h2 className="text-xl font-semibold mb-4 border-b pb-2">
                    Order Details (#{(order.orderId || order.id).substring(0, 8)})
                </h2>

                {/* Order Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-6 text-sm">
                    {/* Customer Info */}
                    <div><strong className="block text-gray-700">Customer:</strong> <span className="text-gray-600">{order.customerName ?? 'N/A'}</span></div>
                    <div><strong className="block text-gray-700">Phone:</strong> <span className="text-gray-600">{order.phoneNumber ?? 'N/A'}</span></div>
                    {/* Order Info */}
                    <div><strong className="block text-gray-700">Date:</strong> <span className="text-gray-600">{formatDate(order.date)}</span></div>
                    <div><strong className="block text-gray-700">Status:</strong> <span>{getStatusBadge(order.status)}</span></div>
                    {/* Address */}
                    <div className="md:col-span-2"><strong className="block text-gray-700">Address:</strong> <span className="text-gray-600">{formatAddress(order.address)}</span></div>
                    {/* Delivery Method */}
                    <div><strong className="block text-gray-700">Delivery Method:</strong> <span className="text-gray-600">{displayDeliveryMethod(order.deliveryMethod)}</span></div>
                    <div><strong className="block text-gray-700">Payment Method:</strong> <span className="text-gray-600">{order.paymentMethod}</span></div>
                </div>





                {/* --- MODIFIED: Items Table --- */}
                <h3 className="text-md font-semibold mb-2">Items Ordered</h3>
                <div className="overflow-x-auto rounded border border-gray-200 mb-6">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-2 text-left font-medium text-gray-600">Product</th>
                                <th className="px-4 py-2 text-center font-medium text-gray-600">Size</th>
                                <th className="px-4 py-2 text-center font-medium text-gray-600">Color</th>
                                <th className="px-4 py-2 text-center font-medium text-gray-600">Qty</th>
                                <th className="px-4 py-2 text-right font-medium text-gray-600">Unit Price</th>
                                <th className="px-4 py-2 text-right font-medium text-gray-600">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                            {hasItems ? (
                                order.items.map((item, index) => (
                                    <tr key={`${item.productId}-${index}`}> {/* Use a more robust key */}
                                        <td className="px-4 py-2 whitespace-nowrap text-gray-700">{item.productName ?? 'N/A'}</td>
                                        <td className="px-4 py-2 text-center text-gray-500">{item.size ?? 'N/A'}</td>
                                        <td className="px-4 py-2 text-center text-gray-500">{item.color ?? 'N/A'}</td>
                                        <td className="px-4 py-2 text-center text-gray-500">{item.quantity ?? 0}</td>
                                        <td className="px-4 py-2 text-right text-gray-500">{safeFixed(item.price)} DA</td>
                                        <td className="px-4 py-2 text-right text-gray-500">{safeFixed((item.price ?? 0) * (item.quantity ?? 0))} DA</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="px-4 py-4 text-center text-gray-500 italic">
                                        No items found for this order.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {/* --- End Items Table --- */}


                {/* --- MODIFIED: Order Totals --- */}
                <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-x-4 text-sm">
                    <div>{/* Empty column for spacing */}</div>
                    <div className="space-y-2 text-right">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Products Total:</span>
                            <span className="font-medium">{safeFixed(order.productsTotal)} DA</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Delivery Fee:</span>
                            <span className="font-medium">{safeFixed(order.deliveryFee)} DA</span>
                        </div>
                        <div className="flex justify-between border-t pt-2 mt-1">
                            <strong className="text-gray-800">Grand Total:</strong>
                            <strong className="text-md text-gray-800">{safeFixed(order.totalPrice)} DA</strong>
                        </div>
                    </div>
                </div>
                {/* --- End Order Totals --- */}

                <style jsx>{`
        @keyframes modal-scale-in {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-modal-scale-in {
          animation: modal-scale-in 0.2s ease-out forwards;
        }
      `}</style>
            </div>
        </div>
    );
};

export default OrderDetailsModal;