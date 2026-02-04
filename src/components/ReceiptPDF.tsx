import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

// --- Interface Definitions (should match OrderForm.tsx) ---
interface OrderItemForPDF {
  name: string;
  size: string;
  color: string;
  quantity: number;
  price: number; // Unit price
}

interface OrderDataForPDF {
  orderId: string;
  items: OrderItemForPDF[]; // Array of items
  productsTotal: number; // Price of products only
  deliveryMethod: 'home' | 'desk' | string;
  deliveryFee: number;
  totalPrice: number; // Grand Total
  customerName: string;
  phoneNumber: string;
  address: {
    wilaya: string; wilaya_ascii: string;
    daira: string; daira_ascii: string;
    commune: string; commune_ascii: string;
    // wilaya_code?: string; // Optional
  };
  status: string;
  createdAt: string | Date; // ISO string or Date object
  createdAtFormatted?: string;
}

// Define props interface using the correct data structure
interface ReceiptPDFProps {
  order: OrderDataForPDF;
}

// Define styles (Add table styles)
const styles = StyleSheet.create({
  page: { padding: 30, fontSize: 10, fontFamily: 'Helvetica' },
  header: { marginBottom: 20, textAlign: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 10 },
  title: { fontSize: 20, marginBottom: 5, fontWeight: 'bold' },
  subtitle: { fontSize: 12, color: 'grey' },
  section: { marginBottom: 15 },
  heading: { fontSize: 14, marginBottom: 8, fontWeight: 'bold', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 3 },
  text: { fontSize: 10, marginBottom: 3 },
  boldText: { fontSize: 10, fontWeight: 'bold', marginBottom: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  divider: { borderBottomWidth: 1, borderBottomColor: '#ccc', marginTop: 10, marginBottom: 10 },
  footer: { marginTop: 30, textAlign: 'center', fontSize: 9, color: 'grey', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10 },
  // Table styles
  table: { display: "flex", width: "auto", borderStyle: "solid", borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 10, borderRadius: 3 }, // Use Tailwind gray-200 approx
  tableRow: { flexDirection: "row", borderBottomColor: '#f1f5f9', borderBottomWidth: 1, alignItems: 'center' }, // Use Tailwind gray-100 approx
  tableRowHeader: { flexDirection: "row", backgroundColor: '#f8fafc', borderBottomColor: '#e2e8f0', borderBottomWidth: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3 }, // Use Tailwind gray-50 approx
  tableColHeader: { padding: 6, fontWeight: 'bold', fontSize: 9 },
  tableCol: { padding: 6, fontSize: 9 },
  // Totals styles
  totalsSection: { marginTop: 15, paddingLeft: '50%' }, // Align totals to the right
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  totalLabel: { fontSize: 10 },
  totalValue: { fontSize: 10, fontWeight: 'bold' },
  grandTotalLabel: { fontSize: 11, fontWeight: 'bold' },
  grandTotalValue: { fontSize: 11, fontWeight: 'bold' },
});


// Helper to safely format numbers
const safeFixed = (value?: number, digits: number = 2) =>
  typeof value === 'number' ? value.toFixed(digits) : '0.00';

// --- Updated ReceiptPDF Component ---
const ReceiptPDF: React.FC<ReceiptPDFProps> = ({ order }) => {
  // Log the received order data for debugging

  // Safe date formatting function
  const formatDate = () => {
    // Prioritize formatted string if available
    if (order.createdAtFormatted) {
      return order.createdAtFormatted;
    }
    // Handle Date object or ISO string
    let dateToFormat: Date | string | undefined;
    if (order.createdAt instanceof Date) {
      dateToFormat = order.createdAt;
    } else if (typeof order.createdAt === 'string') {
      dateToFormat = order.createdAt;
    }

    if (!dateToFormat) return 'Date not available';

    try {
      // Ensure it's a Date object for toLocaleString
      const dateObj = (typeof dateToFormat === 'string') ? new Date(dateToFormat) : dateToFormat;
      if (isNaN(dateObj.getTime())) return 'Invalid Date'; // Check validity

      return dateObj.toLocaleString('fr-DZ', { // Use appropriate locale
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch (error) {
      console.error("Error formatting date in PDF:", error);
      return 'Date Error';
    }
  };

  // Format delivery method string
  const formatDeliveryMethod = (method: string) => {
      if (method === 'home') return 'Home Delivery';
      if (method === 'desk') return 'Desk Delivery (Stop Desk)';
      return method || 'N/A';
  }

  return (
    <Document>
      <Page style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Order Receipt</Text>
          <Text style={styles.subtitle}>Thank you for your purchase!</Text>
        </View>

        {/* Order Information */}
        <View style={styles.section}>
          <Text style={styles.heading}>Order Summary</Text>
          <View style={styles.row}>
            <Text style={styles.text}>Order ID:</Text>
            <Text style={styles.boldText}>{order.orderId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.text}>Date:</Text>
            <Text style={styles.boldText}>{formatDate()}</Text>
          </View>
           {/* Optional: Display status if needed */}
          {/* <View style={styles.row}>
            <Text style={styles.text}>Status:</Text>
            <Text style={styles.boldText}>{order.status}</Text>
          </View> */}
        </View>

        {/* Customer Information */}
        <View style={styles.section}>
          <Text style={styles.heading}>Customer Information</Text>
           <View style={styles.row}>
            <Text style={styles.text}>Name:</Text>
            <Text style={styles.boldText}>{order.customerName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.text}>Phone:</Text>
            <Text style={styles.boldText}>{order.phoneNumber}</Text>
          </View>
        </View>

        {/* Address Information */}
        <View style={styles.section}>
          <Text style={styles.heading}>Delivery Address</Text>
          <Text style={styles.text}>
            {/* Use the correct ASCII fields from the address object */}
            {`${order.address?.commune_ascii ?? ''}, ${order.address?.daira_ascii ?? ''}, ${order.address?.wilaya_ascii ?? 'Address N/A'}`}
          </Text>
           <View style={styles.row}>
            <Text style={styles.text}>Delivery Method:</Text>
            <Text style={styles.boldText}>{formatDeliveryMethod(order.deliveryMethod)}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* --- Product Items Table --- */}
        <View style={styles.section}>
            <Text style={styles.heading}>Items Ordered</Text>
            <View style={styles.table}>
                {/* Table Header */}
                <View style={styles.tableRowHeader}>
                    <Text style={[styles.tableColHeader, { width: '30%' }]}>Product</Text>
                    <Text style={[styles.tableColHeader, { width: '15%', textAlign: 'center' }]}>Size</Text>
                    <Text style={[styles.tableColHeader, { width: '15%', textAlign: 'center' }]}>Color</Text>
                    <Text style={[styles.tableColHeader, { width: '10%', textAlign: 'center' }]}>Qty</Text>
                    <Text style={[styles.tableColHeader, { width: '15%', textAlign: 'right' }]}>Unit Price</Text>
                    <Text style={[styles.tableColHeader, { width: '15%', textAlign: 'right' }]}>Subtotal</Text>
                </View>
                {/* Table Body - Loop through items */}
                {/* Add check for items array existence */}
                {order.items && order.items.length > 0 ? (
                    order.items.map((item, index) => (
                    <View style={styles.tableRow} key={index}>
                        <Text style={[styles.tableCol, { width: '30%' }]}>{item.name ?? 'N/A'}</Text>
                        <Text style={[styles.tableCol, { width: '15%', textAlign: 'center' }]}>{item.size ?? 'N/A'}</Text>
                        <Text style={[styles.tableCol, { width: '15%', textAlign: 'center' }]}>{item.color ?? 'N/A'}</Text>
                        <Text style={[styles.tableCol, { width: '10%', textAlign: 'center' }]}>{item.quantity ?? 0}</Text>
                        <Text style={[styles.tableCol, { width: '15%', textAlign: 'right' }]}>{safeFixed(item.price)} DA</Text>
                        <Text style={[styles.tableCol, { width: '15%', textAlign: 'right' }]}>{safeFixed((item.price ?? 0) * (item.quantity ?? 0))}</Text>
                    </View>
                    ))
                ) : (
                     <View style={styles.tableRow}>
                         <Text style={[styles.tableCol, { width: '100%', textAlign: 'center', fontStyle: 'italic' }]}>No items found.</Text>
                    </View>
                )}
            </View>
        </View>
        {/* --- End Product Items Table --- */}


        {/* --- Updated Totals Section --- */}
        <View style={styles.totalsSection}>
             <View style={styles.totalRow}>
               <Text style={styles.totalLabel}>Products Total:</Text>
               <Text style={styles.totalValue}>{safeFixed(order.productsTotal)} DA</Text>
             </View>
             <View style={styles.totalRow}>
               <Text style={styles.totalLabel}>Delivery Fee:</Text>
               <Text style={styles.totalValue}>{safeFixed(order.deliveryFee)} DA</Text>
             </View>
             <View style={styles.totalRow} wrap={false}> {/* Prevent wrap just for this */}
               <Text style={styles.grandTotalLabel}>Grand Total:</Text>
               <Text style={styles.grandTotalValue}>{safeFixed(order.totalPrice)} DA</Text>
             </View>
         </View>
        {/* --- End Totals Section --- */}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Thank you for your order!</Text>
          <Text>Expect delivery in 7-10 days</Text>
        </View>
      </Page>
    </Document>
  );
};

export default ReceiptPDF;