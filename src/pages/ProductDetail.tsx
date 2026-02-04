import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { db } from '@/lib/firebase';
import { doc, getDoc, addDoc, collection, serverTimestamp, updateDoc } from 'firebase/firestore';
import { type Product } from '@/components/customer/ProductCard';
import { useTranslation } from 'react-i18next';
import { Loader2, ChevronLeft, ChevronRight, ShoppingCart, Trash2, CheckCircle, Minus, Plus } from 'lucide-react';
import { toast } from "sonner";
import { getWilayas, getDairas, getCommunes } from '@/utils/algerianCities';

// --- Interface Definitions ---

// Address component types (ensure wilaya includes tarif fields)
interface Wilaya {
  code: string;
  name: string;
  name_ascii: string;
  tarif_dom?: number; // Home delivery fee
  tarif_desk?: number; // Desk delivery fee
}
interface Daira { name: string; name_ascii: string; }
interface Commune { name: string; name_ascii: string; }

// Structure for each item within the PDF data (Kept for success message data)
interface OrderItemForPDF {
  name: string;
  size: string;
  color: string;
  quantity: number;
  price: number; // Unit price
}

// Updated structure for the data passed to the PDF component (Kept for success message data)
interface OrderDataForPDF {
  orderId: string; // This will now be the Firestore Document ID
  items: OrderItemForPDF[];
  productsTotal: number;
  paymentMethod: string;
  deliveryMethod: string;
  deliveryFee: number;
  totalPrice: number;
  customerName: string;
  phoneNumber: string;
  address: {
    wilaya: string; wilaya_ascii: string;
    daira: string; daira_ascii: string;
    commune: string; commune_ascii: string;
  };
  status: string;
  createdAt: string | Date;
  createdAtFormatted?: string;
}

// Updated Product interface expectation - Ensure 'stock' is included
interface Product {
  id: string;
  name: string;
  price: number;
  stock: number; // Ensure stock is part of the Product interface
  images: string[]; // Changed from 'image' to 'images' to match ProductDetail
  category: string;
  description: string;
  availableSizes: string[];
  colors?: string[]; // REQUIRED for color selection in form
}

// Structure for each item row in the form
type OrderItemValue = {
  size: string;
  color: string;
  quantity: number;
};

// Main form values structure
type OrderFormValues = {
  orderItems: OrderItemValue[];
  customerName: string;
  wilaya: string; // Stores Wilaya code
  daira: string;
  commune: string;
  phoneNumber: string;
  deliveryMethod: 'home' | 'desk' | ''; // Delivery choice
  paymentMethod: 'On delivery' | 'CCP' | 'BaridiMob' | ''; // Delivery choice
};

// --- Color Mapping (Copied from ProductDetail) ---
const availableColorOptions = [
  { name: 'Red', value: '#FF0000', ringColor: 'ring-red-500' },
  { name: 'Blue', value: '#0000FF', ringColor: 'ring-blue-500' },
  { name: 'Yellow', value: '#FFFF00', ringColor: 'ring-yellow-400' },
  { name: 'Green', value: '#008000', ringColor: 'ring-green-500' },
  { name: 'Orange', value: '#FFA500', ringColor: 'ring-orange-500' },
  { name: 'Purple', value: '#800080', ringColor: 'ring-purple-500' },
  { name: 'Pink', value: '#FFC0CB', ringColor: 'ring-pink-400' },
  { name: 'Grona', value: '#A52A2A', ringColor: 'ring-amber-700' },
  { name: 'Brown', value: '#964B00', ringColor: 'ring-amber-700' },
  { name: 'Black', value: '#000000', ringColor: 'ring-gray-500' },
  { name: 'White', value: '#FFFFFF', ringColor: 'ring-gray-500' },
  { name: 'Gray', value: '#808080', ringColor: 'ring-gray-400' },
];
const getColorValue = (name: string): string | undefined => {
  if (typeof name !== 'string') return undefined;
  const cleanedName = name.trim().toLowerCase();
  return availableColorOptions.find(opt => opt.name.toLowerCase() === cleanedName)?.value;
};

// Cart Storage Key (Copied from ProductDetail)
const CART_STORAGE_KEY = 'shoppingCartIds';

const ProductDetail = () => {
  const { t } = useTranslation();
  const { productId: routeProductId } = useParams<{ productId: string }>();
  const navigate = useNavigate();

  // --- State from ProductDetail ---
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInCart, setIsInCart] = useState(false);
  // Removed showOrderForm state and logic as the form is always shown

  // Image Gallery State/Refs (Copied from ProductDetail)
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const swipeMinDistance = 50;

  // --- State from OrderForm ---
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedWilaya, setSelectedWilaya] = useState('');
  const [selectedDaira, setSelectedDaira] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderDataForPDF, setOrderDataForPDF] = useState<OrderDataForPDF | null>(null);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [stockErrorMessage, setStockErrorMessage] = useState<string | null>(null);

  // --- Form Hooks (Copied from OrderForm) ---
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
    getValues,
    reset
  } = useForm<OrderFormValues>({
    defaultValues: {
      orderItems: [{ size: '', color: '', quantity: 1 }],
      customerName: '',
      phoneNumber: '',
      wilaya: '',
      daira: '',
      commune: '',
      deliveryMethod: '',
      paymentMethod: '',
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "orderItems" });

  // Watch fields needed for dynamic calculations and clearing stock error
  const orderItemsWatch = useWatch({ control, name: 'orderItems' });
  const watchedWilayaCode = useWatch({ control, name: 'wilaya' });
  const watchedDeliveryMethod = useWatch({ control, name: 'deliveryMethod' });

  // --- Effects ---

  // Scroll to top on component mount (Copied from ProductDetail)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fetch Product Data (Copied from ProductDetail, adjusted Product type)
  useEffect(() => {
    if (!routeProductId) {
      setError(t('productDetailErrorNotFound'));
      setLoading(false);
      setProduct(null);
      return;
    }
    const fetchProduct = async () => {
      setLoading(true); setError(null); setProduct(null); setCurrentImageIndex(0);
      try {
        const productRef = doc(db, 'products', routeProductId);
        const productDoc = await getDoc(productRef);
        if (productDoc.exists()) {
          const productData = productDoc.data();
          setProduct({
            id: productDoc.id,
            name: productData.name || 'N/A',
            price: typeof productData.price === 'number' ? productData.price : 0,
            stock: typeof productData.stock === 'number' ? productData.stock : 0,
            images: Array.isArray(productData.images) ? productData.images : [],
            category: productData.category || 'N/A',
            description: productData.description || '',
            availableSizes: Array.isArray(productData.availableSizes) ? productData.availableSizes : [],
            colors: Array.isArray(productData.colors) ? productData.colors.filter((c): c is string => typeof c === 'string') : [],
          } as Product);
        } else { setError(t('productDetailErrorNotFound')); }
      } catch (err) { setError(t('productDetailErrorLoading')); }
      finally { setLoading(false); }
    };
    fetchProduct();
  }, [routeProductId, t]);

  // Check Cart Status (Copied from ProductDetail)
  const checkCartStatus = useCallback(() => {
    if (!routeProductId) return;
    try {
      const existingCartString = localStorage.getItem(CART_STORAGE_KEY);
      const cartIds: string[] = existingCartString ? JSON.parse(existingCartString) : [];
      if (Array.isArray(cartIds)) { setIsInCart(cartIds.includes(routeProductId)); }
      else { setIsInCart(false); }
    } catch (e) { setIsInCart(false); }
  }, [routeProductId]);

  useEffect(() => {
    checkCartStatus();
    const handleStorageChange = (event: StorageEvent) => { if (event.key === CART_STORAGE_KEY) { checkCartStatus(); } };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [routeProductId, checkCartStatus]);

  // Effect to clear stock error message when order items change (Copied from OrderForm)
  useEffect(() => {
    setStockErrorMessage(null); // Clear error when items or quantities change
  }, [orderItemsWatch]);

  // Effect for Delivery Fee calculation (Copied from OrderForm)
  useEffect(() => {
    // Fetch address data inside the effect to ensure it's available
    const wilayasData: Wilaya[] = getWilayas();

    if (!watchedWilayaCode || !watchedDeliveryMethod) {
      setDeliveryFee(0); return;
    }
    const wilayaData = wilayasData.find(w => w.code === watchedWilayaCode);
    if (!wilayaData) {
      setDeliveryFee(0); return;
    }
    let fee = (watchedDeliveryMethod === 'home')
      ? (wilayaData.tarif_dom ?? 0)
      : (watchedDeliveryMethod === 'desk' ? (wilayaData.tarif_desk ?? 0) : 0);
    setDeliveryFee(isNaN(fee) ? 0 : fee);
  }, [watchedWilayaCode, watchedDeliveryMethod]); // Added wilayas as dependency

  // --- Image Navigation and Swipe Handlers (Copied from ProductDetail) ---
  const goToPreviousImage = () => {
    if (!product?.images || product.images.length <= 1) return;
    const newIndex = currentImageIndex === 0 ? product.images.length - 1 : currentImageIndex - 1;
    setCurrentImageIndex(newIndex);
  };
  const goToNextImage = () => {
    if (!product?.images || product.images.length <= 1) return;
    const newIndex = currentImageIndex === product.images.length - 1 ? 0 : currentImageIndex + 1;
    setCurrentImageIndex(newIndex);
  };
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => { touchEndX.current = null; touchStartX.current = e.targetTouches[0].clientX; };
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => { touchEndX.current = e.targetTouches[0].clientX; };
  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > swipeMinDistance) goToNextImage();
    else if (distance < -swipeMinDistance) goToPreviousImage();
    touchStartX.current = null; touchEndX.current = null;
  };

  // --- Add/Remove Cart Logic (Copied from ProductDetail) ---
  const handleCartAction = () => {
    if (!product || !product.id) { toast.error(t('productDetailCartError')); return; }
    const productIdToModify = product.id;
    try {
      const existingCartString = localStorage.getItem(CART_STORAGE_KEY);
      let cartIds: string[] = existingCartString ? JSON.parse(existingCartString) : [];
      if (!Array.isArray(cartIds)) { cartIds = []; }
      const productIndex = cartIds.indexOf(productIdToModify);
      if (productIndex > -1) { // Remove
        cartIds.splice(productIndex, 1);
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
        setIsInCart(false);
        toast.success(`${product.name} ${t('productDetailCartRemoveSuccess')}`);
      } else { // Add
        cartIds.push(productIdToModify);
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
        setIsInCart(true);
        toast.success(t('productDetailCartSuccess'));
      }
    } catch (err) { toast.error(t('productDetailCartError')); }
  };

  // --- Form Submission Handler (Copied from OrderForm, adjusted) ---
  const onSubmit = async (data: OrderFormValues) => {
    setStockErrorMessage(null); // Clear previous stock error message

    if (!data.orderItems || data.orderItems.length === 0) { toast.error(t('orderFormAlertAddItem')); return; }
    if (!data.deliveryMethod) { toast.error(t('orderFormAlertSelectDelivery')); return; }
    if (!data.paymentMethod) { toast.error(t('orderFormAlertSelectPayment')); return; }

    setIsSubmitting(true);

    // --- Stock Check ---
    const totalOrderedQuantity = data.orderItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

    if (product && totalOrderedQuantity > product.stock) {
      setStockErrorMessage(t('orderFormStockError', { availableStock: product.stock, orderedQuantity: totalOrderedQuantity }));
      setIsSubmitting(false);
      return; // Stop the submission
    }
    // --- End Stock Check ---

    // Find Address Objects
    const wilayasData: Wilaya[] = getWilayas(); // Fetch again for submission
    const selectedWilayaObj = wilayasData.find(w => w.code === data.wilaya);
    const currentDairas = getDairas(data.wilaya);
    const selectedDairaObj = currentDairas.find(d => d.name === data.daira);
    const currentCommunes = getCommunes(data.wilaya, data.daira);
    const selectedCommuneObj = currentCommunes.find(c => c.name === data.commune);

    if (!selectedWilayaObj || !selectedDairaObj || !selectedCommuneObj) {
      toast.error("Error finding complete address details."); setIsSubmitting(false); return;
    }

    try {
      // --- Update Product Stock in Firestore ---
      if (product) { // Ensure product is not null
        const productRef = doc(db, 'products', product.id);
        const newStock = product.stock - totalOrderedQuantity;
        await updateDoc(productRef, { stock: newStock });
        // Update local product state with new stock
        setProduct(prevProduct => prevProduct ? { ...prevProduct, stock: newStock } : null);
      }
      // --- End Update Product Stock ---

      const now = new Date();
      const calculatedProductsTotal = data.orderItems.reduce((sum, item) => sum + (product ? product.price * (Number(item.quantity) || 0) : 0), 0); // Recalculate
      const calculatedDeliveryFee = deliveryFee; // Use state
      const calculatedGrandTotal = calculatedProductsTotal + calculatedDeliveryFee;

      const itemsForFirestore = data.orderItems.map(item => ({
        productId: product?.id, productName: product?.name, // Use optional chaining
        size: item.size, color: item.color,
        quantity: Number(item.quantity) || 0, price: product?.price // Use optional chaining
      }));

      const fullOrderDataForFirestore = {
        customerName: data.customerName, phoneNumber: data.phoneNumber,
        address: {
          wilaya: selectedWilayaObj.name, wilaya_ascii: selectedWilayaObj.name_ascii, wilaya_code: selectedWilayaObj.code,
          daira: selectedDairaObj.name, daira_ascii: selectedDairaObj.name_ascii,
          commune: selectedCommuneObj.name, commune_ascii: selectedCommuneObj.name_ascii,
        },
        items: itemsForFirestore,
        productsTotal: calculatedProductsTotal,
        paymentMethod: data.paymentMethod,
        deliveryMethod: data.deliveryMethod,
        deliveryFee: calculatedDeliveryFee,
        totalPrice: calculatedGrandTotal,
        status: 'Non Confirmé',
        createdAt: now.toISOString(),
        createdAtFormatted: now.toLocaleString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }), // Example format
        serverTimestamp: serverTimestamp()
      };

      const ordersRef = collection(db, 'orders');
      const docRef = await addDoc(ordersRef, fullOrderDataForFirestore);
      const firestoreDocId = docRef.id;

      const pdfData: OrderDataForPDF = { // Prepare data for success message display
        orderId: firestoreDocId,
        items: fullOrderDataForFirestore.items.map(item => ({
          name: item.productName || 'N/A', size: item.size, color: item.color,
          quantity: item.quantity, price: item.price || 0,
        })),
        productsTotal: fullOrderDataForFirestore.productsTotal,
        paymentMethod: fullOrderDataForFirestore.paymentMethod,
        deliveryMethod: fullOrderDataForFirestore.deliveryMethod,
        deliveryFee: fullOrderDataForFirestore.deliveryFee,
        totalPrice: fullOrderDataForFirestore.totalPrice,
        customerName: fullOrderDataForFirestore.customerName,
        phoneNumber: fullOrderDataForFirestore.phoneNumber,
        address: fullOrderDataForFirestore.address,
        status: fullOrderDataForFirestore.status,
        createdAt: fullOrderDataForFirestore.createdAt,
        createdAtFormatted: fullOrderDataForFirestore.createdAtFormatted,
      };

      setOrderDataForPDF(pdfData);
      setOrderSuccess(true);
      reset(); // Reset the form fields
      // Optionally navigate away or show a success modal
      // navigate('/order-success'); // Example navigation

    } catch (error) {
      console.error('Error submitting order or updating stock:', error);
      toast.error(t('orderFormSubmissionError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format price helper (Copied from ProductDetail)
  const formatPrice = (price: number) => `${(price ?? 0).toFixed(2)} DA`;

  // Determine image source (Copied from ProductDetail)
  const currentImageSrc = (product?.images && product.images.length > 0)
    ? product.images[currentImageIndex]
    : '/placeholder-image.png';

  // Fetch address data (Copied from OrderForm)
  const wilayas: Wilaya[] = getWilayas();
  const dairas: Daira[] = getDairas(selectedWilaya);
  const communes: Commune[] = getCommunes(selectedWilaya, selectedDaira);

  // Add new item row (Copied from OrderForm)
  const addNewItem = () => { append({ size: '', color: '', quantity: 1 }); };

  // --- Calculations (Copied from OrderForm) ---
  const calculateProductsTotal = () => {
    const items = getValues('orderItems');
    return items.reduce((sum, item) => sum + (product ? product.price * (Number(item.quantity) || 0) : 0), 0);
  };
  const productsTotal = calculateProductsTotal();
  const grandTotal = productsTotal + deliveryFee;
  // --- End Calculations ---


  // --- JSX Return ---
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <main className="container mx-auto py-12 px-4 flex-grow">
        {/* --- Loading / Error States --- */}
        {loading ? (
          <div className="text-center flex justify-center items-center h-full">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-2 mx-auto" />
              <p className="text-tulip-charcoal">{t('productDetailLoading')}</p>
            </div>
          </div>
        ) : error || !product ? (
          <div className="text-center text-red-500 bg-red-50 p-4 rounded-md">
            <p>{error || t('productDetailErrorNotFound')}</p>
          </div>
        ) : orderSuccess && orderDataForPDF ? (
          // --- Success Message ---
          <div className="max-w-md mx-auto"> {/* Center the success message */}
            <div className="bg-white rounded-lg p-6 md:p-8 w-full text-center shadow-xl border border-green-200">
              <CheckCircle className="h-12 w-12 md:h-16 md:w-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-xl md:text-2xl font-semibold mb-3">{t('orderFormSuccessTitle', 'Order Placed Successfully!')}</h2>
              <p className="mb-5 text-gray-600 text-sm md:text-base">{t('orderFormSuccessInfo', 'We will contact you shortly to confirm your order details.')}</p>
              {/* Optionally display some order details here from orderDataForPDF */}
              {/* Example: <p className="text-sm text-gray-500">Order ID: {orderDataForPDF.orderId}</p> */}
              <Button onClick={() => navigate('/')} className="w-full">
                {t('orderFormSuccessHomeButton', 'Return to Homepage')}
              </Button>
            </div>
          </div>
          // --- End Success Message ---
        ) : (
          // --- Product Details and Order Form Grid ---
          <div className="flex flex-col gap-8 md:gap-12">
             {/* Go Back Button - Moved to the top left */}
             <div className="w-full flex justify-start">
                <Button type="button" variant="ghost" onClick={() => navigate(-1)} className="mb-4"> {t('orderFormGoBack')} </Button> {/* Added navigation */}
             </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">

              {/* Image Gallery Section + Add to Cart Button */}
              <div className="flex flex-col space-y-4"> {/* Added flex-col and space-y for button spacing */}
                <div className="relative aspect-square overflow-hidden bg-gray-100 rounded-lg group" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
                  <img src={currentImageSrc} alt={`${product.name} - Image ${currentImageIndex + 1}`} className="w-full h-full object-contain transition-opacity duration-300 ease-in-out" key={currentImageIndex} loading="eager" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-image.png'; }} />
                  {product.images && product.images.length > 1 && (
                    <>
                      <Button variant="ghost" size="icon" className="absolute top-1/2 left-2 md:left-4 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={goToPreviousImage} aria-label="Previous Image"> <ChevronLeft size={24} /> </Button>
                      <Button variant="ghost" size="icon" className="absolute top-1/2 right-2 md:right-4 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={goToNextImage} aria-label="Next Image"> <ChevronRight size={24} /> </Button>
                    </>
                  )}
                  {product.images && product.images.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/40 text-white text-xs px-2 py-1 rounded-full">{currentImageIndex + 1} / {product.images.length}</div>
                  )}
                </div>
                 {/* Add/Remove Cart Button - Moved here */}
                 <div className="w-full"> {/* Ensure button takes full width */}
                    <Button
                        className={`w-full py-3 text-base transition-colors duration-200 ease-in-out ${isInCart ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-gray-700 hover:bg-gray-800 text-white'}`}
                        onClick={handleCartAction}
                        disabled={loading || !product}
                      >
                        {isInCart ? (
                          <> <Trash2 size={18} className="mr-2" /> {t('productDetailCartRemoveButton', 'Remove from Cart')} </>
                        ) : (
                          <> <ShoppingCart size={18} className="mr-2" /> {t('productDetailCartButton')} </>
                        )}
                      </Button>
                    </div>
              </div>


              {/* Product Details and Form Column */}
              <div className="space-y-6 flex flex-col">

                {/* Details Content Area */}
                <div className="flex-grow space-y-6">
                  {/* Name and Category */}
                  <div>
                    <h1 className="text-3xl font-playfair font-bold text-tulip-charcoal mb-2">{product.name}</h1>
                    <p className="text-xl text-tulip-charcoal/70">{product.category}</p>
                  </div>
                  {/* Price */}
                  <div className="text-2xl font-bold text-tulip-charcoal">{formatPrice(product.price)}</div>
                  {/* Description */}
                  {product.description && (
                    <div className="space-y-2">
                      <h2 className="text-lg font-semibold text-tulip-charcoal">{t('productDetailDescriptionTitle')}</h2>
                      <p className="text-tulip-charcoal/80">{product.description}</p>
                    </div>
                  )}
                  {/* Sizes and Colors display removed as requested from the initial view */}
                </div>

                {/* Integrated Order Form - Always Rendered */}
                <div className="bg-white p-6 rounded-md shadow-sm">
                  {/* Removed the internal "Go Back" button */}
                  <h2 className="text-2xl font-playfair font-semibold mb-4">{t('orderFormTitle', { productName: product.name })}</h2>

                  {/* Product Info Reference */}
                  <div className="mb-6 p-4 bg-tulip-blush/10 rounded-md text-sm">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium">{product.name}</span>
                      <span className="font-medium">{(product.price ?? 0).toFixed(2)} {t('currencySymbol')} {t('orderFormUnitPrice')}</span>
                    </div>
                    
                  </div>

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                    {/* --- Order Items List --- */}
                    <div className="space-y-4 border p-4 rounded-md bg-gray-50/50">
                      <Label className="text-lg font-semibold text-gray-800">{t('orderFormConfigureItemsTitle')}</Label>
                      {fields.map((item, index) => (
                        <div key={item.id} className="flex flex-col md:flex-row items-start md:items-end gap-3 border-b border-gray-200 pb-4">
                          {/* Size Select */}
                          <div className='flex-grow w-full md:w-auto md:flex-basis-1/3'>
                            <Label htmlFor={`orderItems.${index}.size`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelSize')}</Label>
                            <Controller name={`orderItems.${index}.size`} control={control} rules={{ required: t('orderFormErrorSizeRequired') }} render={({ field }) => (
                              <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger className="input-field h-9 text-sm bg-white"><SelectValue placeholder={t('orderFormPlaceholderSize')} /></SelectTrigger>
                                <SelectContent>{(product.availableSizes ?? []).map((size) => (<SelectItem key={size} value={size}>{size}</SelectItem>))}</SelectContent>
                              </Select>
                            )} />
                            {errors.orderItems?.[index]?.size && <p className="text-red-500 text-xs mt-1">{errors.orderItems[index]?.size?.message}</p>}
                          </div>
                          {/* Color Select */}
                          <div className='flex-grow w-full md:w-auto md:flex-basis-1/3'>
                            <Label htmlFor={`orderItems.${index}.color`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelColor')}</Label>
                            {(product.colors && product.colors.length > 0) ? (
                              <Controller name={`orderItems.${index}.color`} control={control} rules={{ required: t('orderFormErrorColorRequired') }} render={({ field }) => (
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <SelectTrigger className="input-field h-9 text-sm bg-white"><SelectValue placeholder={t('orderFormPlaceholderColor')} /></SelectTrigger>
                                  <SelectContent>{(product.colors ?? []).map((colorName) => (<SelectItem key={colorName} value={colorName}>{colorName}</SelectItem>))}</SelectContent>
                                </Select>
                              )} />
                            ) : (<p className="text-xs text-gray-500 pt-4 italic">{t('orderFormNoProductColors')}</p>)}
                            {errors.orderItems?.[index]?.color && <p className="text-red-500 text-xs mt-1">{errors.orderItems[index]?.color?.message}</p>}
                          </div>
                          {/* Quantity */}
                          <div className='w-full md:w-auto'>
                            <Label htmlFor={`orderItems.${index}.quantity`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelQuantity')}</Label>
                            <div className="flex items-center">
                              <Button type="button" variant="outline" size="icon" className="border-tulip-blush h-9 w-9 bg-white" onClick={() => setValue(`orderItems.${index}.quantity`, Math.max(1, (Number(getValues(`orderItems.${index}.quantity`)) || 0) - 1))}> <Minus size={14} /> </Button>
                              <Controller name={`orderItems.${index}.quantity`} control={control} defaultValue={1} rules={{ required: true, min: 1 }} render={({ field }) => (<Input {...field} type="number" min="1" className="w-12 h-9 text-center mx-1 input-field bg-white" onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)} />)} />
                              <Button type="button" variant="outline" size="icon" className="border-tulip-blush h-9 w-9 bg-white" onClick={() => setValue(`orderItems.${index}.quantity`, (Number(getValues(`orderItems.${index}.quantity`)) || 0) + 1)}> <Plus size={14} /> </Button>
                            </div>
                            {errors.orderItems?.[index]?.quantity && <p className="text-red-500 text-xs mt-1">{t('orderFormErrorQuantityMin')}</p>}
                          </div>
                          {/* Remove Button */}
                          <div className="ml-auto flex-shrink-0 self-center md:self-end">
                            {fields.length > 1 && (<Button type="button" variant="ghost" size="icon" className="text-red-500 hover:bg-red-100 h-9 w-9" onClick={() => remove(index)}> <Trash2 size={16} /> </Button>)}
                          </div>
                        </div>
                      ))}
                      <Button type="button" variant="outline" onClick={addNewItem} className="mt-3 text-sm border-dashed border-gray-400 text-gray-600 hover:bg-gray-100"> <Plus size={16} className="mr-1" /> {t('orderFormAddItemButton')} </Button>
                    </div>
                    {/* --- End Order Items --- */}

                    {/* --- Customer and Address Info --- */}
                    <div className="space-y-4 border p-4 rounded-md">
                      <Label className="text-lg font-semibold text-gray-800">{t('orderFormContactAddressTitle')}</Label>
                      <div>
                        <Label htmlFor="customerName">{t('orderFormLabelFullName')}</Label>
                        <Input id="customerName" {...register("customerName", { required: t('orderFormErrorFullNameRequired') })} placeholder={t('orderFormPlaceholderFullName')} />
                        {errors.customerName && <p className="text-red-500 text-sm mt-1">{errors.customerName.message}</p>}
                      </div>
                      <div>
                        <Label htmlFor="phoneNumber">{t('orderFormLabelPhone')}</Label>
                        <Input id="phoneNumber" type="tel" {...register("phoneNumber", { required: t('orderFormErrorPhoneRequired'), pattern: { value: /^[0-9]{10}$/, message: t('orderFormErrorPhonePattern') } })} placeholder={t('orderFormPlaceholderPhone')} />
                        {errors.phoneNumber && <p className="text-red-500 text-sm mt-1">{errors.phoneNumber.message}</p>}
                      </div>
                      {/* Address Selects */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label htmlFor="wilaya">{t('orderFormLabelWilaya')}</Label>
                          <Controller name="wilaya" control={control} rules={{ required: t('orderFormErrorWilayaRequired') }} render={({ field }) => (
                            <Select value={field.value} onValueChange={(value) => { field.onChange(value); setSelectedWilaya(value); setValue('daira', ''); setValue('commune', ''); setSelectedDaira(''); }}>
                              <SelectTrigger className="input-field"><SelectValue placeholder="Select Wilaya" /></SelectTrigger>
                              <SelectContent>{wilayas.map((w) => (<SelectItem key={w.code} value={w.code}>{w.name_ascii} - {w.name}</SelectItem>))}</SelectContent>
                            </Select>
                          )} />
                          {errors.wilaya && <p className="text-red-500 text-sm mt-1">{errors.wilaya.message}</p>}
                        </div>
                        <div>
                          <Label htmlFor="daira">{t('orderFormLabelDaira')}</Label>
                          <Controller name="daira" control={control} rules={{ required: t('orderFormErrorDairaRequired') }} render={({ field }) => (<Select value={field.value} onValueChange={(value) => { field.onChange(value); setSelectedDaira(value); setValue('commune', ''); }} disabled={!selectedWilaya}> <SelectTrigger className="input-field"><SelectValue placeholder="Select Daira" /></SelectTrigger> <SelectContent>{dairas.map((d) => (<SelectItem key={d.name} value={d.name}>{d.name_ascii} - {d.name}</SelectItem>))}</SelectContent> </Select>)} />
                          {errors.daira && <p className="text-red-500 text-sm mt-1">{errors.daira.message}</p>}
                        </div>
                        <div>
                          <Label htmlFor="commune">{t('orderFormLabelCommune')}</Label>
                          <Controller name="commune" control={control} rules={{ required: t('orderFormErrorCommuneRequired') }} render={({ field }) => (<Select value={field.value} onValueChange={field.onChange} disabled={!selectedDaira}> <SelectTrigger className="input-field"><SelectValue placeholder="Select Commune" /></SelectTrigger> <SelectContent>{communes.map((c) => (<SelectItem key={c.name} value={c.name}>{c.name_ascii} - {c.name}</SelectItem>))}</SelectContent> </Select>)} />
                          {errors.commune && <p className="text-red-500 text-sm mt-1">{errors.commune.message}</p>}
                        </div>
                      </div>
                    </div>
                    {/* --- End Customer and Address --- */}

                    {/* --- Payment Method --- */}
                    <div className="space-y-2 border p-4 rounded-md">
                      <Label className="text-lg font-semibold text-gray-800">{t('orderFormPaymentMethodTitle')}</Label>
                      <Controller name="paymentMethod" control={control} rules={{ required: t('orderFormErrorPaymenMethodRequired') }} render={({ field }) => (
                        <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-col sm:flex-row gap-4 pt-2" >
                          <Label htmlFor="payment-ccp" className="flex items-center cursor-pointer">
                            <RadioGroupItem value="CCP" id="payment-ccp" />
                            <span className='pl-1'>{t('orderFormPaymentMethodCcp')}</span>
                          </Label>
                          <Label htmlFor="payment-baridimob" className="flex items-center cursor-pointer">
                            <RadioGroupItem value="BaridiMob" id="payment-baridimob" />
                            <span className='pl-1'>{t('orderFormPaymentMethodCard')}</span>
                          </Label>
                          <Label htmlFor="payment-ondelivery" className="flex items-center cursor-pointer">
                            <RadioGroupItem value="On delivery" id="payment-ondelivery" />
                            <span className='pl-1'>{t('orderFormPaymentMethodCash')}</span>
                          </Label>
                        </RadioGroup>
                      )} />
                      {errors.paymentMethod && <p className="text-red-500 text-sm mt-1">{errors.paymentMethod.message}</p>}
                      {<p className="text-xs text-gray-500 mt-1">{t('orderFormPaymentMethodInfo')}</p>}
                    </div>
                    <div className="space-y-2 border p-4 rounded-md">
                      <Label className="text-lg font-semibold text-gray-800">{t('orderFormDeliveryMethodTitle')}</Label>
                      <Controller name="deliveryMethod" control={control} rules={{ required: t('orderFormErrorDeliveryMethodRequired') }} render={({ field }) => (
                        <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-col sm:flex-row gap-4 pt-2" >
                          <Label htmlFor="del-home" className="flex items-center cursor-pointer">
                            <RadioGroupItem value="home" id="del-home" disabled={!watchedWilayaCode} />
                            <span className='pl-1'>{t('orderFormDeliveryMethodHome')}</span>
                          </Label>
                          <Label htmlFor="del-desk" className="flex items-center cursor-pointer">
                            <RadioGroupItem value="desk" id="del-desk" disabled={!watchedWilayaCode} />
                            <span className='pl-1'>{t('orderFormDeliveryMethodDesk')}</span>
                          </Label>
                        </RadioGroup>
                      )} />
                      {errors.deliveryMethod && <p className="text-red-500 text-sm mt-1">{errors.deliveryMethod.message}</p>}
                      {!watchedWilayaCode && <p className="text-xs text-gray-500 mt-1">{t('orderFormDeliveryMethodInfo')}</p>}
                    </div>
                    {/* --- End Delivery Method --- */}

                    {/* --- Order Summary --- */}
                    <div className="bg-tulip-blush/10 p-4 rounded-md my-4 space-y-2 border border-tulip-blush/30">
                      <h3 className="text-md font-semibold mb-3 text-gray-800">{t('orderFormSummaryTitle')}</h3>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">{t('orderFormSummaryProducts')}</span>
                        <span className="font-medium">{productsTotal.toFixed(2)} {t('currencySymbol')}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">{t('orderFormSummaryDeliveryFee')}</span>
                        <span className="font-medium">
                          {watchedDeliveryMethod && watchedWilayaCode ? `${deliveryFee.toFixed(2)} DA`  : t('orderFormSummaryPlaceholderFee')}
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-t border-tulip-blush/50 pt-2 mt-2">
                        <span className="font-bold text-gray-800">{t('orderFormSummaryTotal')}</span>
                        <span className="font-bold text-xl text-tulip-charcoal">{grandTotal.toFixed(2)} {t('currencySymbol')}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">{t('orderFormSummaryDeliveryTime')}</span>
                        {/* Add estimated delivery time based on wilaya/method if available */}
                      </div>
                    </div>
                    {/* --- End Order Summary --- */}

                    {/* Stock Error Message */}
                    {stockErrorMessage && (
                      <p className="text-red-500 text-sm text-center mt-2">{stockErrorMessage}</p>
                    )}

                    {/* Submit Button */}
                    <Button type="submit" className="w-full py-3 text-base bg-tulip-charcoal hover:bg-tulip-charcoal/90" disabled={isSubmitting}>
                      {isSubmitting ? t('orderFormSubmittingButton') : t('orderFormSubmitButton')}
                    </Button>
                  </form>
                </div>
                {/* --- End Integrated Order Form --- */}

              </div> {/* End Product Details and Form Column */}
            </div> {/* End Grid */}
          </div> // End flex-col for top button positioning
        )} {/* End Conditional Rendering */}
      </main>
      <Footer />
    </div> // End Parent Div
  );
};

export default ProductDetail;
