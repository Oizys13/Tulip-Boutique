// src/pages/CartPage.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react'; 
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Minus, Plus, Trash2, Loader2, AlertCircle, ShoppingCart, CheckCircle } from 'lucide-react';
import { type Product } from '@/components/customer/ProductCard';
import { db } from '@/lib/firebase';
import { collection, doc, getDoc, getDocs, where, query, addDoc, serverTimestamp, Timestamp, DocumentReference, updateDoc } from 'firebase/firestore'; 
import { Link, useNavigate } from 'react-router-dom';
import { getWilayas, getDairas, getCommunes } from '@/utils/algerianCities';
import { useTranslation } from 'react-i18next';
import { toast } from "sonner";
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

// --- Interface Definitions ---
interface Wilaya { code: string; name: string; name_ascii: string; tarif_dom?: number; tarif_desk?: number; }
interface Daira { name: string; name_ascii: string; }
interface Commune { name: string; name_ascii: string; }

// Extended Product interface - Ensure stock is here
interface CartProduct extends Product {
    stock: number; // Make sure stock is included
    // Original images property as an array
    images: string[];
}

// Represents a single configured item row in the cart form
type CartFormItemValue = {
    productId: string;
    size: string;
    color: string;
    quantity: number;
};

// Structure for the entire cart form
type CartFormValues = {
    cartItems: CartFormItemValue[];
    customerName: string;
    wilaya: string;
    daira: string;
    commune: string;
    phoneNumber: string;
    deliveryMethod: 'home' | 'desk' | '';
    paymentMethod: 'On delivery' | 'CCP' | 'BaridiMob' | '';
};

// LocalStorage Key (Stores array of product IDs, potentially duplicates)
const CART_STORAGE_KEY = 'shoppingCartIds';

// --- CartPage Component ---
const CartPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    // State
    const [productDetailsMap, setProductDetailsMap] = useState<Map<string, CartProduct>>(new Map());
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedWilaya, setSelectedWilaya] = useState('');
    const [selectedDaira, setSelectedDaira] = useState('');
    const [deliveryFee, setDeliveryFee] = useState<number>(0);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [orderSuccess, setOrderSuccess] = useState(false);
    const [finalOrderId, setFinalOrderId] = useState<string | null>(null);
    // State for cart-level stock error message
    const [cartStockErrorMessage, setCartStockErrorMessage] = useState<string | null>(null);

    // --- React Hook Form Setup ---
    const {
        control,
        handleSubmit,
        formState: { errors },
        watch,
        setValue,
        getValues,
        reset,
        register
    } = useForm<CartFormValues>({
        defaultValues: {
            cartItems: [], // Start empty, populated by useEffect
            customerName: '', phoneNumber: '',
            wilaya: '', daira: '', commune: '',
            deliveryMethod: '',
            paymentMethod: '',
        }
    });

    // useFieldArray for managing the cart item configurations
    const { fields, append, remove, replace } = useFieldArray({
        control,
        name: "cartItems"
    });

    // Watchers
    const watchedCartItems = useWatch({ control, name: 'cartItems' });
    const watchedWilayaCode = useWatch({ control, name: 'wilaya' });
    const watchedDeliveryMethod = useWatch({ control, name: 'deliveryMethod' });

    // Address data
    const wilayas: Wilaya[] = getWilayas();
    const dairas: Daira[] = getDairas(selectedWilaya);
    const communes: Commune[] = getCommunes(selectedWilaya, selectedDaira);

    // --- Effect to Load Initial Cart Items ---
    useEffect(() => {
        let isMounted = true;
        const loadCartProducts = async () => {
            setLoadingProducts(true);
            setFetchError(null);
            setProductDetailsMap(new Map());
             // Clear stock error on load
            setCartStockErrorMessage(null);
            reset({ // Reset form fully on load
                cartItems: [], customerName: '', phoneNumber: '',
                wilaya: '', daira: '', commune: '', deliveryMethod: '', paymentMethod: ''
            });

            try {
                const cartIdString = localStorage.getItem(CART_STORAGE_KEY);
                const cartIds: string[] = cartIdString ? JSON.parse(cartIdString) : [];

                if (!isMounted || !Array.isArray(cartIds) || cartIds.length === 0) {
                    if (isMounted) setLoadingProducts(false); return;
                }
                const validCartIds = cartIds.filter(id => typeof id === 'string' && id.trim() !== '');
                if (validCartIds.length === 0) {
                    if (isMounted) setLoadingProducts(false); return;
                }

                // Fetch details for unique IDs
                const uniqueProductIds = [...new Set(validCartIds)];
                const productPromises = uniqueProductIds.map(id => getDoc(doc(db, "products", id.trim())));
                const productDocs = await Promise.all(productPromises);

                const fetchedDetailsMap = new Map<string, CartProduct>();
                const missingIdsFromFetch: string[] = [];
                productDocs.forEach((docSnap, index) => {
                    const requestedId = uniqueProductIds[index];
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        // --- Type Check and Default Values for Product Detail ---
                        const productDetail: CartProduct = {
                            id: docSnap.id,
                            name: typeof data.name === 'string' ? data.name : t('productNameUnavailable', 'N/A'),
                            price: typeof data.price === 'number' ? data.price : 0,
                            // Ensure stock is read
                            stock: typeof data.stock === 'number' ? data.stock : 0,
                            // Ensure images is read as an array
                            images: Array.isArray(data.images) ? data.images.filter((img): img is string => typeof img === 'string') : [],
                            category: typeof data.category === 'string' ? data.category : t('productCategoryUnavailable', 'N/A'),
                            description: typeof data.description === 'string' ? data.description : '',
                            availableSizes: Array.isArray(data.availableSizes) ? data.availableSizes.filter((s): s is string => typeof s === 'string') : [],
                            colors: Array.isArray(data.colors) ? data.colors.filter((c): c is string => typeof c === 'string') : [],
                        };
                        fetchedDetailsMap.set(requestedId, productDetail);
                    } else {
                        missingIdsFromFetch.push(requestedId);
                    }
                });

                if (!isMounted) return;
                setProductDetailsMap(fetchedDetailsMap);

                // --- Populate Initial Form Fields ---
                // Create ONE initial row for each valid product ID found in localStorage
                const initialFormItems: CartFormItemValue[] = [];
                const finalValidIdsInCart: string[] = [];

                validCartIds.forEach(productId => {
                    if (fetchedDetailsMap.has(productId)) {
                        initialFormItems.push({
                            productId: productId,
                            size: '', // User must configure
                            color: '', // User must configure
                            quantity: 1
                        });
                        finalValidIdsInCart.push(productId);
                    }
                });

                // Replace the entire field array with these initial items
                replace(initialFormItems);

                // Update localStorage if items were missing
                if (missingIdsFromFetch.length > 0) {
                    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(finalValidIdsInCart));
                    toast.warn(t('cartPageWarningItemsNotFound', "Some items previously in your cart were not found and have been removed."));
                }

            } catch (err: any) {
                console.error("Error loading cart:", err);
                if (isMounted) setFetchError(t('cartPageErrorLoad', `Failed to load cart details: ${err.message}`));
            } finally {
                if (isMounted) setLoadingProducts(false);
            }
        };
        loadCartProducts();
        return () => { isMounted = false; };
    }, [replace, reset, t]); // Dependencies

    // --- Group Cart Items by Product ID for Rendering ---
    const groupedCartItems = useMemo(() => {
        // `fields` is the array from useFieldArray, containing { id, productId, size, color, quantity }
        // We need to associate the original index with each field for removal purposes
        const fieldsWithIndex = fields.map((field, index) => ({ ...field, originalIndex: index }));

        return fieldsWithIndex.reduce((acc, field) => {
            const productId = field.productId;
            if (!acc[productId]) {
                acc[productId] = [];
            }
            acc[productId].push(field);
            return acc;
        }, {} as Record<string, Array<CartFormItemValue & { id: string; originalIndex: number }>>); // Type assertion for accumulator
    }, [fields]); // Recalculate only when fields array changes

    // --- Dynamic Stock Validation Effect ---
    // This effect runs whenever the cart items (quantities, etc.) or product details change
    useEffect(() => {
        // Only run if products have been loaded and there are items in the cart
        // Check if productDetailsMap is populated and fields has items before proceeding
        if (loadingProducts || productDetailsMap.size === 0 || fields.length === 0) {
             setCartStockErrorMessage(null); // Clear error if still loading or cart is empty
             return;
        }

        const stockErrors: string[] = [];
        const productQuantities: Record<string, number> = {}; // To sum up quantities per product

        // Calculate total quantity ordered for each product
        fields.forEach(item => { // Use 'fields' directly as it's the source of truth for form items
            if (item.productId) {
                productQuantities[item.productId] = (productQuantities[item.productId] || 0) + (Number(item.quantity) || 0);
            }
        });

        // Check against available stock
        for (const productId in productQuantities) {
            const orderedQuantity = productQuantities[productId];
            const productDetail = productDetailsMap.get(productId);

            if (!productDetail) {
                // This case should ideally not happen if productDetailsMap is correctly populated
                console.warn(`Product details not found for ID ${productId} during dynamic stock check.`);
                stockErrors.push(t('cartPageStockErrorDetailsMissing', `Could not verify stock for a product (ID: ${productId}).`));
                continue;
            }

            if (orderedQuantity > productDetail.stock) {
                stockErrors.push(t('cartPageStockErrorInsufficient', {
                    productName: productDetail.name,
                    orderedQuantity: orderedQuantity,
                    availableStock: productDetail.stock,
                    defaultValue: `Insufficient stock for ${productDetail.name}. You ordered ${orderedQuantity}, but only ${productDetail.stock} are available.`
                }));            }
        }

        if (stockErrors.length > 0) {
            // Display all stock errors
            setCartStockErrorMessage(stockErrors.join(' ')); // Join messages with space
        } else {
            setCartStockErrorMessage(null); // Clear error if stock is sufficient
        }

    }, [watchedCartItems, productDetailsMap, loadingProducts, fields, t]); // Dependencies for dynamic validation
    // Removed groupedCartItems from dependencies as it's derived from fields and productDetailsMap,
    // and including it could potentially cause unnecessary re-runs or timing issues.


    // --- Calculations ---
    const calculateProductsTotal = useCallback(() => {
        const formItems = getValues('cartItems') || [];
        return formItems.reduce((sum, item) => {
            const product = productDetailsMap.get(item.productId);
            const price = product?.price ?? 0;
            const quantity = Number(item.quantity) || 0;
            return sum + (price * quantity);
        }, 0);
    }, [getValues, productDetailsMap]);

    const productsTotal = calculateProductsTotal();
    const grandTotal = productsTotal + deliveryFee;
    // --- End Calculations ---

    // --- Effect for Delivery Fee ---
    useEffect(() => {
        if (!watchedWilayaCode || !watchedDeliveryMethod) { setDeliveryFee(0); return; }
        const wilayaData = wilayas.find(w => w.code === watchedWilayaCode);
        if (!wilayaData) { setDeliveryFee(0); return; }
        let fee = (watchedDeliveryMethod === 'home') ? (wilayaData.tarif_dom ?? 0) : (watchedDeliveryMethod === 'desk' ? (wilayaData.tarif_desk ?? 0) : 0);
        setDeliveryFee(isNaN(fee) ? 0 : fee);
    }, [watchedWilayaCode, watchedDeliveryMethod, wilayas]);
    // --- End Fee Effect ---

    // --- Function to Add a New Configuration Row for an Existing Product ---
    const addConfiguration = useCallback((productId: string) => {
        if (!productDetailsMap.has(productId)) {
            toast.error(t('cartPageErrorAddConfigNoDetails', "Cannot add configuration: product details missing."));
            return;
        }
        // Append a new item object to the form's field array
        append({
            productId: productId,
            size: '', // New row starts unconfigured
            color: '', // New row starts unconfigured
            quantity: 1
        });
        // Also add the productId to localStorage to keep it in sync
        try {
             const cartIdString = localStorage.getItem(CART_STORAGE_KEY);
             let cartIds: string[] = cartIdString ? JSON.parse(cartIdString) : [];
             cartIds.push(productId); // Add the ID again
             localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
        } catch (err) {
            console.error("Failed to update cart storage on add configuration:", err);
            toast.error(t('cartPageErrorUpdateStorage', "Failed to update cart storage."));
        }
    }, [append, productDetailsMap, t]); // Dependencies: append function, product details map, translation

    // --- Function to Remove a Specific Configuration Row ---
    const removeConfiguration = useCallback((index: number, productIdToRemove: string) => {
        // 1. Remove from form state using the index
        remove(index);

        // 2. Remove one instance from localStorage
        try {
            const cartIdString = localStorage.getItem(CART_STORAGE_KEY);
            let cartIds: string[] = cartIdString ? JSON.parse(cartIdString) : [];
            if (Array.isArray(cartIds)) {
                const itemIndexInStorage = cartIds.findIndex(id => id === productIdToRemove);
                if (itemIndexInStorage !== -1) {
                    cartIds.splice(itemIndexInStorage, 1);
                    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
                    toast.success(t('cartPageSuccessItemRemoved', "Configuration removed."));
                } else {
                    console.warn(`Product ID ${productIdToRemove} not found in localStorage for removal at index ${index}.`);
                    toast.warn(t('cartPageWarningItemNotFoundStorage', "Item already removed or cart out of sync."));
                }
            }
        } catch (err) {
            console.error("Failed to update cart storage on remove:", err);
            toast.error(t('cartPageErrorUpdateStorage', "Failed to update cart storage."));
        }
    }, [remove, t]); // Dependencies: remove function, translation

    // --- Form Submission Handler ---
    const onSubmit = async (data: CartFormValues) => {
        // Clear previous stock error message
        setCartStockErrorMessage(null);

        // Basic validation
        if (!data.cartItems || data.cartItems.length === 0) {
            toast.error(t('orderFormAlertAddItem', 'Please configure items before placing an order.')); return;
        }
        if (!data.deliveryMethod) {
            toast.error(t('orderFormAlertSelectDelivery', 'Please select a delivery method.')); return;
        }
        if (!data.paymentMethod) {
            toast.error(t('orderFormAlertSelectPayment', 'Please select a payment method.')); return;
        }
        // Detailed validation: Check each item for required size/color
        for (const [index, item] of data.cartItems.entries()) {
            const product = productDetailsMap.get(item.productId);
            if (!product) continue; // Should not happen if loaded correctly
            const hasSizes = product.availableSizes && product.availableSizes.length > 0;
            const hasColors = product.colors && product.colors.length > 0;

            if (hasSizes && !item.size) {
                toast.error(t('orderFormErrorSizeRequiredForItem', `Please select a size for ${product.name} (item ${index + 1}).`)); return;
            }
            if (hasColors && !item.color) {
                 toast.error(t('orderFormErrorColorRequiredForItem', `Please select a color for ${product.name} (item ${index + 1}).`)); return;
            }
             if (!item.quantity || item.quantity < 1) {
                 toast.error(t('orderFormErrorQuantityMinForItem', `Please enter a valid quantity (at least 1) for ${product.name} (item ${index + 1}).`)); return;
             }
        }

        setIsSubmitting(true);

        // --- Stock Validation for the entire cart (Final Check) ---
        const stockErrors: string[] = [];
        const productQuantities: Record<string, number> = {}; // To sum up quantities per product

        // Calculate total quantity ordered for each product
        data.cartItems.forEach(item => {
            if (item.productId) {
                productQuantities[item.productId] = (productQuantities[item.productId] || 0) + (Number(item.quantity) || 0);
            }
        });

        // Check against available stock
        for (const productId in productQuantities) {
            const orderedQuantity = productQuantities[productId];
            const productDetail = productDetailsMap.get(productId);

            if (!productDetail) {
                console.warn(`Product details not found for ID ${productId} during final stock check.`);
                stockErrors.push(t('cartPageStockErrorDetailsMissing', `Could not verify stock for a product (ID: ${productId}).`));
                continue;
            }

            if (orderedQuantity > productDetail.stock) {
                stockErrors.push(t('cartPageStockErrorInsufficient', `Insufficient stock for ${productDetail.name}. You ordered ${orderedQuantity}, but only ${productDetail.stock} are available.`));
            }
        }

        if (stockErrors.length > 0) {
            // Display all stock errors
            setCartStockErrorMessage(stockErrors.join(' ')); // Join messages with space
            setIsSubmitting(false);
            return; // Stop submission if stock is insufficient
        }
        // --- End Stock Validation (Final Check) ---


        const selectedWilayaObj = wilayas.find(w => w.code === data.wilaya);
        const currentDairas = getDairas(data.wilaya);
        const selectedDairaObj = currentDairas.find(d => d.name === data.daira);
        const currentCommunes = getCommunes(data.wilaya, data.daira);
        const selectedCommuneObj = currentCommunes.find(c => c.name === data.commune);

        if (!selectedWilayaObj || !selectedDairaObj || !selectedCommuneObj) {
            toast.error(t('orderFormAlertAddressError', 'Invalid address selection. Please check Wilaya, Daira, and Commune.'));
            setIsSubmitting(false); return;
        }

        try {
            const finalProductsTotal = calculateProductsTotal(); // Use calculated total
            const finalDeliveryFee = deliveryFee;
            const finalGrandTotal = finalProductsTotal + finalDeliveryFee;

            // Map form items to Firestore structure
            const itemsForFirestore = data.cartItems.map(formItem => {
                const productDetail = productDetailsMap.get(formItem.productId);
                return {
                    productId: formItem.productId,
                    productName: productDetail?.name ?? t('productNameUnknown', 'Unknown Product'),
                    size: formItem.size,
                    color: formItem.color,
                    quantity: Number(formItem.quantity) || 0,
                    price: productDetail?.price ?? 0
                };
            }).filter(item => item.quantity > 0); // Filter out any zero quantity items

            if (itemsForFirestore.length === 0) {
                 toast.error(t('orderFormAlertNoValidItems', "Cannot place an order with no valid items."));
                 setIsSubmitting(false); return;
            }

            // Construct Firestore order data
            const fullOrderDataForFirestore = {
                customerName: data.customerName, phoneNumber: data.phoneNumber,
                address: {
                    wilaya: selectedWilayaObj.name, wilaya_ascii: selectedWilayaObj.name_ascii, wilaya_code: selectedWilayaObj.code,
                    daira: selectedDairaObj.name, daira_ascii: selectedDairaObj.name_ascii,
                    commune: selectedCommuneObj.name, commune_ascii: selectedCommuneObj.name_ascii,
                },
                items: itemsForFirestore,
                productsTotal: finalProductsTotal,
                paymentMethod: data.paymentMethod,
                deliveryMethod: data.deliveryMethod,
                deliveryFee: finalDeliveryFee,
                totalPrice: finalGrandTotal,
                status: 'Non Confirmé',
                createdAt: serverTimestamp(), // Use server timestamp
            };

            const ordersRef = collection(db, 'orders');
            const docRef: DocumentReference = await addDoc(ordersRef, fullOrderDataForFirestore);
            const firestoreDocId = docRef.id;

            // --- Update Product Stock in Firestore ---
            // Iterate through the items in the successfully placed order
            for (const item of itemsForFirestore) {
                const productRef = doc(db, 'products', item.productId);
                // Fetch current stock again to be safe in case it changed between validation and submission
                const productSnap = await getDoc(productRef);

                if (productSnap.exists()) {
                    const currentStock = productSnap.data().stock || 0;
                    const orderedQuantity = item.quantity || 0;
                    const newStock = Math.max(0, currentStock - orderedQuantity); // Ensure stock doesn't go below zero

                    await updateDoc(productRef, {
                        stock: newStock
                    });
                    console.log(`Updated stock for product ${item.productId}. New stock: ${newStock}`);
                } else {
                    console.warn(`Product ${item.productId} not found for stock update after order.`);
                    // Handle this error: potentially alert admin or log for manual correction
                }
            }
            // --- End Update Product Stock ---


            // --- Post-Success Actions ---
            localStorage.removeItem(CART_STORAGE_KEY);
            setProductDetailsMap(new Map()); // Clear product details
            replace([]); // Clear form items using replace
            reset({ // Reset other form fields
              customerName: '', phoneNumber: '',
              wilaya: '', daira: '', commune: '', deliveryMethod: '', paymentMethod: ''
            });
            setOrderSuccess(true);
            setFinalOrderId(firestoreDocId);
            toast.success(t('orderFormSuccessToast', 'Order placed successfully!'));

        } catch (error: any) {
            console.error("Error submitting order:", error);
            toast.error(t('orderFormAlertSubmitError', `Order submission failed: ${error.message}`));
        } finally {
            setIsSubmitting(false);
        }
    };
    // --- End onSubmit ---

    // --- Success Overlay Render ---
    if (orderSuccess && finalOrderId) {
        return (
            <>
                <Navbar/>
                <main className="container mx-auto py-12 px-4 flex items-center justify-center" style={{minHeight: 'calc(100vh - 200px)'}}>
                    <div className="bg-white rounded-lg p-6 md:p-8 max-w-md w-full text-center shadow-xl border border-green-200">
                        <CheckCircle className="h-12 w-12 md:h-16 md:w-16 text-green-500 mx-auto mb-4" />
                        <h2 className="text-xl md:text-2xl font-semibold mb-3">{t('orderFormSuccessTitle', 'Order Placed Successfully!')}</h2>
                        <p className="mb-5 text-gray-600 text-sm md:text-base">{t('orderFormSuccessInfo', 'We will contact you shortly to confirm your order details.')}</p>
                        {/* Optional: Link to order details page if you have one */}
                        {/* <p className="mb-4 text-sm text-gray-700">Your Order ID: <span className="font-mono font-semibold">{finalOrderId}</span></p> */}
                        <Button onClick={() => navigate('/')} className="w-full">
                            {t('orderFormSuccessHomeButton', 'Return to Homepage')}
                        </Button>
                    </div>
                </main>
                <Footer/>
            </>
        );
    }

    // --- Main Cart Form Render ---
    return (
        <>
            <Navbar />
            <main className="container mx-auto py-8 md:py-12 px-4">
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-playfair font-bold mb-6 md:mb-8 text-tulip-charcoal">
                    {t('cartPageTitle', 'Your Shopping Cart')}
                </h1>

                {/* Loading State */}
                {loadingProducts ? (
                    <div className="text-center py-10"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-2" /><p>{t('cartPageLoading', 'Loading Cart Items...')}</p></div>
                /* Error State */
                ) : fetchError ? (
                    <div className="text-center text-red-600 bg-red-50 p-4 rounded-md border border-red-200"><AlertCircle className="h-6 w-6 mx-auto mb-2" /><p className="font-semibold">{t('cartPageErrorTitle', 'Error Loading Cart')}</p><p className="text-sm mb-3">{fetchError}</p><Button onClick={() => window.location.reload()} variant="destructive" size="sm">{t('cartPageReloadButton', 'Reload Page')}</Button></div>
                /* Empty Cart State */
                ) : Object.keys(groupedCartItems).length === 0 ? ( // Check if grouped items object is empty
                     <div className="text-center py-10 border-2 border-dashed rounded-md bg-gray-50"><ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-600 mb-4">{t('cartPageEmpty', 'Your cart is currently empty.')}</p><Link to="/catalogue"><Button>{t('cartPageBrowse', 'Start Shopping')}</Button></Link></div>
                /* Cart Items Present State */
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-start">

                        {/* --- Cart Items Section (Grouped by Product) --- */}
                        <div className="lg:col-span-2 space-y-6"> {/* Increased space between product groups */}
                             {/* Iterate over grouped items */}
                             {Object.entries(groupedCartItems).map(([productId, items]) => {
                                 const productDetail = productDetailsMap.get(productId);
                                 if (!productDetail) return null; // Skip if product details somehow missing

                                 // Calculate total quantity ordered for this product across all its configurations
                                 const totalOrderedQuantityForProduct = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
                                 const isStockSufficientForProduct = totalOrderedQuantityForProduct <= productDetail.stock;

                                 return (
                                     <div key={productId} className="border p-4 rounded-md bg-white shadow-sm space-y-4"> {/* Container for each product group */}
                                         {/* Product Header */}
                                         <div className="flex items-center gap-4 pb-3 border-b">
                                             <div className="w-16 h-16 flex-shrink-0 bg-gray-100 rounded overflow-hidden border">
                                                 <img
                                                     // Use the first image from the productDetail.images array
                                                     src={productDetail.images && productDetail.images.length > 0 ? productDetail.images[0] : 'https://placehold.co/100x100/eee/ccc?text=No+Image'}
                                                     alt={productDetail.name}
                                                     className="w-full h-full object-cover"
                                                     onError={(e) => (e.currentTarget.src = 'https://placehold.co/100x100/eee/ccc?text=Error')}
                                                 />
                                             </div>
                                             <div>
                                                 <h3 className="font-semibold text-lg">{productDetail.name}</h3>
                                                 <p className="text-sm text-gray-600">{t('cartPageItemPrice', `Unit Price: ${productDetail.price.toFixed(2)} DA`)}</p>
                                                 {/* Display Available Stock */}
                                                 
                                                 {/* Display Product-Specific Stock Error if insufficient */}
                                                 {!isStockSufficientForProduct && (
                                                      <p className="text-red-600 text-xs mt-1 font-semibold">
                                                          {t('cartPageStockErrorInsufficientProduct', `You have ordered ${totalOrderedQuantityForProduct} units of ${productDetail.name}, but only ${productDetail.stock} are available.`)}
                                                      </p>
                                                  )}
                                             </div>
                                         </div>

                                         {/* Configuration Rows for this Product */}
                                         {items.map((item) => ( // item here includes originalIndex
                                             <div key={item.id} /* useFieldArray item id */
                                                  className="flex flex-col sm:flex-row items-start gap-3 pt-3"> {/* Configuration row */}

                                                 {/* Configuration Inputs */}
                                                 <div className="flex-grow grid grid-cols-2 sm:grid-cols-3 gap-3 items-end w-full sm:w-auto">
                                                     {/* Size Select */}
                                                     <div>
                                                         <Label htmlFor={`cartItems.${item.originalIndex}.size`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelSize', 'Size')}</Label>
                                                         <Controller
                                                             name={`cartItems.${item.originalIndex}.size`}
                                                             control={control}
                                                             rules={{ required: productDetail.availableSizes?.length > 0 ? t('orderFormErrorSizeRequired', 'Size is required') : false }}
                                                             render={({ field }) => (
                                                                 <Select value={field.value} onValueChange={field.onChange} disabled={!productDetail.availableSizes || productDetail.availableSizes.length === 0}>
                                                                     <SelectTrigger className="input-field h-9 text-sm bg-white w-full">
                                                                         <SelectValue placeholder={productDetail.availableSizes?.length > 0 ? t('orderFormPlaceholderSize', 'Select Size') : t('orderFormNoSizes', 'N/A')} />
                                                                     </SelectTrigger>
                                                                     <SelectContent>{(productDetail.availableSizes ?? []).map(size => <SelectItem key={size} value={size}>{size}</SelectItem>)}</SelectContent>
                                                                 </Select>
                                                             )}
                                                         />
                                                         {errors.cartItems?.[item.originalIndex]?.size && <p className="text-red-500 text-xs mt-1">{errors.cartItems[item.originalIndex]?.size?.message}</p>}
                                                     </div>

                                                     {/* Color Select */}
                                                     <div>
                                                         <Label htmlFor={`cartItems.${item.originalIndex}.color`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelColor', 'Color')}</Label>
                                                         {(productDetail.colors && productDetail.colors.length > 0) ? (
                                                             <Controller name={`cartItems.${item.originalIndex}.color`} control={control} rules={{ required: t('orderFormErrorColorRequired', 'Color is required') }} render={({ field }) => (
                                                                 <Select value={field.value} onValueChange={field.onChange}>
                                                                     <SelectTrigger className="input-field h-9 text-sm bg-white w-full"><SelectValue placeholder={t('orderFormPlaceholderColor', 'Select Color')} /></SelectTrigger>
                                                                     <SelectContent>{(productDetail.colors ?? []).map(colorName => <SelectItem key={colorName} value={colorName}>{colorName}</SelectItem>)}</SelectContent>
                                                                 </Select>
                                                             )} />
                                                         ) : ( <p className="text-xs text-gray-500 pt-4 italic">{t('orderFormNoProductColors', 'No colors')}</p> )}
                                                         {errors.cartItems?.[item.originalIndex]?.color && <p className="text-red-500 text-xs mt-1">{errors.cartItems[item.originalIndex]?.color?.message}</p>}
                                                     </div>

                                                     {/* Quantity Input */}
                                                     <div>
                                                         <Label htmlFor={`cartItems.${item.originalIndex}.quantity`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelQuantity', 'Quantity')}</Label>
                                                         <div className="flex items-center">
                                                             <Button type="button" variant="outline" size="icon" className="border-gray-300 h-9 w-9 bg-white rounded-r-none" onClick={() => { const currentVal = Number(getValues(`cartItems.${item.originalIndex}.quantity`)) || 1; setValue(`cartItems.${item.originalIndex}.quantity`, Math.max(1, currentVal - 1), { shouldValidate: true }); }}> <Minus size={14} /> </Button>
                                                             <Controller name={`cartItems.${item.originalIndex}.quantity`} control={control} defaultValue={1} rules={{ required: true, min: { value: 1, message: t('orderFormErrorQuantityMin', 'Min quantity is 1') } }} render={({ field }) => ( <Input {...field} type="number" min="1" className="w-12 h-9 text-center mx-0 border-l-0 border-r-0 rounded-none input-field bg-white focus:z-10" onChange={(e) => { const val = parseInt(e.target.value, 10); field.onChange(isNaN(val) || val < 1 ? 1 : val); }} /> )} />
                                                             <Button type="button" variant="outline" size="icon" className="border-gray-300 h-9 w-9 bg-white rounded-l-none" onClick={() => { const currentVal = Number(getValues(`cartItems.${item.originalIndex}.quantity`)) || 0; setValue(`cartItems.${item.originalIndex}.quantity`, currentVal + 1, { shouldValidate: true }); }}> <Plus size={14} /> </Button>
                                                         </div>
                                                         {errors.cartItems?.[item.originalIndex]?.quantity && <p className="text-red-500 text-xs mt-1">{errors.cartItems[item.originalIndex]?.quantity?.message}</p>}
                                                     </div>
                                                 </div> {/* End Grid */}

                                                 {/* Remove Button for this specific configuration */}
                                                 <div className="ml-auto flex-shrink-0 pt-2 sm:pt-0 self-center sm:self-end">
                                                     <Button type="button" variant="ghost" size="icon" className="text-red-500 hover:bg-red-100 h-9 w-9" title={t('cartPageRemoveItem', 'Remove Item')} onClick={() => removeConfiguration(item.originalIndex, item.productId)}> <Trash2 size={16} /> </Button>
                                                 </div>
                                             </div> /* End Configuration Row */
                                         ))}

                                         {/* Add Another Configuration Button */}
                                         <div className="pt-3 border-t mt-2">
                                             <Button type="button" variant="outline" size="sm" onClick={() => addConfiguration(productId)} className="text-sm border-dashed border-gray-400 text-gray-600 hover:bg-gray-100">
                                                 <Plus size={16} className="mr-1" /> {t('orderFormAddItemButton', 'Add another configuration')}
                                             </Button>
                                         </div>
                                     </div> /* End Product Group Container */
                                 );
                             })}
                        </div>
                        {/* --- End Cart Items Section --- */}


                        {/* --- Order Summary & Details Section (Right/Sidebar) --- */}
                        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-24">
                            {/* Contact & Address Form Fields */}
                             <div className="space-y-4 border p-4 rounded-md bg-white shadow-sm">
                                 <Label className="text-lg font-semibold text-gray-800">{t('orderFormContactAddressTitle', 'Contact & Address')}</Label>
                                 {/* Customer Name */}
                                 <div><Label htmlFor="customerName" className="text-sm font-medium">{t('orderFormLabelFullName', 'Full Name')}</Label><Input id="customerName" {...register("customerName", { required: t('orderFormErrorFullNameRequired', 'Full name is required') })} placeholder={t('orderFormPlaceholderFullName', 'Enter your full name')} className="input-field mt-1"/>{errors.customerName && <p className="text-red-500 text-xs mt-1">{errors.customerName.message}</p>}</div>
                                 {/* Phone Number */}
                                 <div><Label htmlFor="phoneNumber" className="text-sm font-medium">{t('orderFormLabelPhone', 'Phone Number')}</Label><Input id="phoneNumber" type="tel" {...register("phoneNumber", { required: t('orderFormErrorPhoneRequired', 'Phone number is required'), pattern: { value: /^[0-9]{10}$/, message: t('orderFormErrorPhonePattern', 'Enter a valid 10-digit phone number') } })} placeholder={t('orderFormPlaceholderPhone', 'e.g., 0XXXXXXXXX')} className="input-field mt-1"/>{errors.phoneNumber && <p className="text-red-500 text-sm mt-1">{errors.phoneNumber.message}</p>}</div>
                                 {/* Address Selects */}
                                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                     {/* Wilaya */}
                                     <div><Label htmlFor="wilaya" className="text-xs font-medium">{t('orderFormLabelWilaya', 'Wilaya')}</Label><Controller name="wilaya" control={control} rules={{ required: t('orderFormErrorWilayaRequired', 'Wilaya is required')}} render={({ field }) => (<Select value={field.value} onValueChange={(v) => { field.onChange(v); setSelectedWilaya(v); setValue('daira','', { shouldValidate: true }); setValue('commune','', { shouldValidate: true }); setSelectedDaira(''); }}><SelectTrigger className="input-field h-9 text-sm mt-1"><SelectValue placeholder={t('orderFormPlaceholderWilaya', 'Select')} /></SelectTrigger><SelectContent>{wilayas.map(w=><SelectItem key={w.code} value={w.code}>{w.name_ascii}</SelectItem>)}</SelectContent></Select>)} />{errors.wilaya && <p className="text-red-500 text-xs mt-1">{errors.wilaya.message}</p>}</div>
                                     {/* Daira */}
                                     <div><Label htmlFor="daira" className="text-xs font-medium">{t('orderFormLabelDaira', 'Daira')}</Label><Controller name="daira" control={control} rules={{ required: t('orderFormErrorDairaRequired', 'Daira is required')}} render={({ field }) => (<Select value={field.value} onValueChange={(v) => { field.onChange(v); setSelectedDaira(v); setValue('commune','', { shouldValidate: true }); }} disabled={!selectedWilaya}><SelectTrigger className="input-field h-9 text-sm mt-1"><SelectValue placeholder={t('orderFormPlaceholderDaira', 'Select')} /></SelectTrigger><SelectContent>{dairas.map(d=><SelectItem key={d.name_ascii} value={d.name}>{d.name_ascii}</SelectItem>)}</SelectContent></Select>)} />{errors.daira && <p className="text-red-500 text-xs mt-1">{errors.daira.message}</p>}</div>
                                     {/* Commune */}
                                     <div><Label htmlFor="commune" className="text-xs font-medium">{t('orderFormLabelCommune', 'Commune')}</Label><Controller name="commune" control={control} rules={{ required: t('orderFormErrorCommuneRequired', 'Commune is required')}} render={({ field }) => (<Select value={field.value} onValueChange={field.onChange} disabled={!selectedDaira}><SelectTrigger className="input-field h-9 text-sm mt-1"><SelectValue placeholder={t('orderFormPlaceholderCommune', 'Select')} /></SelectTrigger><SelectContent>{communes.map(c=><SelectItem key={c.name_ascii} value={c.name}>{c.name_ascii}</SelectItem>)}</SelectContent></Select>)} />{errors.commune && <p className="text-red-500 text-xs mt-1">{errors.commune.message}</p>}</div>
                                 </div>
                             </div>

                            {/* Payment Method Selection */}
                            <div className="space-y-2 border p-4 rounded-md bg-white shadow-sm">
                                 <Label className="text-lg font-semibold text-gray-800">{t('orderFormPaymentMethodTitle', 'Payment Method')}</Label>
                                 <Controller name="paymentMethod" control={control} rules={{ required: t('orderFormErrorPaymentMethodRequired', 'Please select a payment method')}} render={({ field }) => ( <RadioGroup {...field} onValueChange={field.onChange} className="flex flex-col sm:flex-row gap-3 pt-2"> 
                                    <Label className={`flex items-center space-x-2 p-3 border rounded-md cursor-pointer flex-1 hover:bg-gray-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50/80 `}> 
                                    <RadioGroupItem value="On delivery"/> 
                                    <span>{t('orderFormPaymentMethodCash')}</span> 
                                    </Label> 
                                    <Label className={`flex items-center space-x-2 p-3 border rounded-md cursor-pointer flex-1 hover:bg-gray-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50/80 `}> 
                                    <RadioGroupItem value="CCP"/> 
                                    <span>{t('orderFormPaymentMethodCcp')}</span> 
                                    </Label> 
                                    <Label className={`flex items-center space-x-2 p-3 border rounded-md cursor-pointer flex-1 hover:bg-gray-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50/80 `}> 
                                    <RadioGroupItem value="BaridiMob"/> 
                                    <span>{t('orderFormPaymentMethodCard')}</span> 
                                    </Label> 
                                    </RadioGroup> )} />
                                 {errors.paymentMethod && <p className="text-red-500 text-sm mt-1">{errors.paymentMethod.message}</p>}
                                 <p className="text-xs text-gray-500 mt-1">{t('orderFormPaymentMethodInfo')}</p>
                             </div>
                            {/* Delivery Method Selection */}
                            <div className="space-y-2 border p-4 rounded-md bg-white shadow-sm">
                                 <Label className="text-lg font-semibold text-gray-800">{t('orderFormDeliveryMethodTitle', 'Delivery Method')}</Label>
                                 <Controller name="deliveryMethod" control={control} rules={{ required: t('orderFormErrorDeliveryMethodRequired', 'Please select a delivery method')}} render={({ field }) => ( <RadioGroup {...field} onValueChange={field.onChange} className="flex flex-col sm:flex-row gap-3 pt-2"> <Label className={`flex items-center space-x-2 p-3 border rounded-md cursor-pointer flex-1 hover:bg-gray-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50/80 ${!watchedWilayaCode ? 'opacity-50 cursor-not-allowed' : ''}`}> <RadioGroupItem value="home" id="del-home" disabled={!watchedWilayaCode}/> <span>{t('orderFormDeliveryMethodHome', 'Home Delivery')}</span> </Label> <Label className={`flex items-center space-x-2 p-3 border rounded-md cursor-pointer flex-1 hover:bg-gray-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50/80 ${!watchedWilayaCode ? 'opacity-50 cursor-not-allowed' : ''}`}> <RadioGroupItem value="desk" id="del-desk" disabled={!watchedWilayaCode}/> <span>{t('orderFormDeliveryMethodDesk', 'Desk Delivery')}</span> </Label> </RadioGroup> )} />
                                 {errors.deliveryMethod && <p className="text-red-500 text-sm mt-1">{errors.deliveryMethod.message}</p>}
                                 {!watchedWilayaCode && <p className="text-xs text-gray-500 mt-1">{t('orderFormDeliveryMethodInfo', 'Select Wilaya to enable delivery options.')}</p>}
                             </div>

                            {/* Order Summary Box */}
                             <div className="bg-tulip-blush/10 p-4 rounded-md my-4 space-y-2 border border-tulip-blush/30">
                                <h3 className="text-lg font-semibold mb-3 text-gray-800">{t('orderFormSummaryTitle', 'Order Summary')}</h3>
                                <div className="flex justify-between items-center text-sm"><span className="text-gray-600">{t('orderFormSummaryProducts', 'Products Total:')}</span><span className="font-medium">{productsTotal.toFixed(2)} DA</span></div>
                                <div className="flex justify-between items-center text-sm"><span className="text-gray-600">{t('orderFormSummaryDeliveryFee', 'Delivery Fee:')}</span><span className="font-medium">{watchedDeliveryMethod && watchedWilayaCode ? `${deliveryFee.toFixed(2)} DA` : t('orderFormSummaryPlaceholderFee', 'Select Wilaya & Method')}</span></div>
                                <div className="flex justify-between items-center border-t border-tulip-blush/50 pt-2 mt-2"><span className="font-bold text-gray-800">{t('orderFormSummaryTotal', 'Grand Total:')}</span><span className="font-bold text-xl text-tulip-charcoal">{grandTotal.toFixed(2)} DA</span></div>
                            </div>

                            {/* Cart-level Stock Error Message */}
                            {cartStockErrorMessage && (
                              <div className="text-red-600 bg-red-50 p-3 rounded-md border border-red-200 text-sm mt-4">
                                  <AlertCircle className="inline h-4 w-4 mr-1" />
                                  <span className="font-semibold">{t('cartPageStockErrorTitle', 'Stock Error:')}</span> {cartStockErrorMessage}
                              </div>
                            )}

                            {/* Submit Button */}
                            <Button type="submit" className="w-full py-3 text-base bg-tulip-charcoal hover:bg-tulip-charcoal/90" disabled={isSubmitting || loadingProducts || Object.keys(groupedCartItems).length === 0 || cartStockErrorMessage !== null}>
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {isSubmitting ? t('orderFormSubmittingButton', 'Placing Order...') : t('orderFormSubmitButton', 'Place Order')}
                            </Button>
                        </div>
                        {/* --- End Summary & Details --- */}

                    </form>
                )}
            </main>
            <Footer />
        </>
    );
};

export default CartPage;
