// src/components/customer/OrderForm.tsx

import React, { useState, useEffect } from 'react';
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"; // Import RadioGroup
import { CheckCircle, Minus, Plus, Trash2 } from 'lucide-react';
import { type Product } from './ProductCard'; // Ensure Product type includes 'colors' and 'stock'
import { db } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp, Timestamp, DocumentReference, doc, updateDoc } from 'firebase/firestore'; // Import doc and updateDoc
import { useNavigate } from 'react-router-dom';
import { getWilayas, getDairas, getCommunes } from '@/utils/algerianCities';
import { PDFDownloadLink } from '@react-pdf/renderer';
import ReceiptPDF from '@/components/ReceiptPDF'; // Needs update for items array
import { useTranslation } from 'react-i18next';
import Navbar from '@/components/layout/Navbar'; // Adjust path if needed
import Footer from '@/components/layout/Footer'; // Adjust path if needed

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

// Structure for each item within the PDF data
interface OrderItemForPDF {
  name: string;
  size: string;
  color: string;
  quantity: number;
  price: number; // Unit price
}

// Updated structure for the data passed to the PDF component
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
  image: string;
  category: string;
  description: string;
  availableSizes: string[];
  colors?: string[]; // REQUIRED for color selection
}

interface OrderFormProps {
  product: Product;
  onBack: () => void;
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



// --- OrderForm Component ---
const OrderForm = ({ product, onBack }: OrderFormProps) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedWilaya, setSelectedWilaya] = useState(''); // For Daira filtering
  const [selectedDaira, setSelectedDaira] = useState('');   // For Commune filtering
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderDataForPDF, setOrderDataForPDF] = useState<OrderDataForPDF | null>(null);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [stockErrorMessage, setStockErrorMessage] = useState<string | null>(null); // New state for stock error message
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
    getValues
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
    useEffect(() => {
      // Scroll to the top of the page when the component mounts
      window.scrollTo(0, 0);
      // Alternatively, for smooth scrolling:
      // window.scroll({ top: 0, left: 0, behavior: 'smooth' });
    }, []); 
  // Effect to clear stock error message when order items change
  useEffect(() => {
    setStockErrorMessage(null); // Clear error when items or quantities change
  }, [orderItemsWatch]);


  // Fetch address data
  const wilayas: Wilaya[] = getWilayas();// Ensure this contains tarif_dom/desk
  const dairas: Daira[] = getDairas(selectedWilaya);
  const communes: Commune[] = getCommunes(selectedWilaya, selectedDaira);

  // --- Calculations ---
  const calculateProductsTotal = () => {
    const items = getValues('orderItems');
    return items.reduce((sum, item) => sum + (product.price * (Number(item.quantity) || 0)), 0);
  };
  const productsTotal = calculateProductsTotal();
  const grandTotal = productsTotal + deliveryFee;
  // --- End Calculations ---

  // --- Effect for Delivery Fee ---
  useEffect(() => {
    if (!watchedWilayaCode || !watchedDeliveryMethod) {
      setDeliveryFee(0); return;
    }
    const wilayaData = wilayas.find(w => w.code === watchedWilayaCode);
    if (!wilayaData) {
      setDeliveryFee(0); return;
    }
    let fee = (watchedDeliveryMethod === 'home')
      ? (wilayaData.tarif_dom ?? 0)
      : (watchedDeliveryMethod === 'desk' ? (wilayaData.tarif_desk ?? 0) : 0);
    setDeliveryFee(isNaN(fee) ? 0 : fee);
  }, [watchedWilayaCode, watchedDeliveryMethod, wilayas]);
  // --- End Effect ---

  // Add new item row
  const addNewItem = () => { append({ size: '', color: '', quantity: 1 }); };

  // --- Form Submission Handler ---
  const onSubmit = async (data: OrderFormValues) => {
    // Clear previous stock error message
    setStockErrorMessage(null);

    if (!data.orderItems || data.orderItems.length === 0) { alert(t('orderFormAlertAddItem')); return; }
    if (!data.deliveryMethod) { alert(t('orderFormAlertSelectDelivery')); return; }
    if (!data.paymentMethod) { alert(t('orderFormAlertSelectPayment')); return; }

    setIsSubmitting(true);

    // --- Stock Check ---
    const totalOrderedQuantity = data.orderItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

    if (totalOrderedQuantity > product.stock) {
      // Set the state variable for the error message
      setStockErrorMessage(t('orderFormStockError', { availableStock: product.stock, orderedQuantity: totalOrderedQuantity }));
      setIsSubmitting(false);
      return; // Stop the submission
    }
    // --- End Stock Check ---


    // Find Address Objects
    const selectedWilayaObj = wilayas.find(w => w.code === data.wilaya);
    const currentDairas = getDairas(data.wilaya); // Use form value for lookup
    const selectedDairaObj = currentDairas.find(d => d.name === data.daira);
    const currentCommunes = getCommunes(data.wilaya, data.daira); // Use form values
    const selectedCommuneObj = currentCommunes.find(c => c.name === data.commune);

    if (!selectedWilayaObj || !selectedDairaObj || !selectedCommuneObj) {
      alert("Error finding complete address details."); setIsSubmitting(false); return;
    }

    try {
      // --- Update Product Stock in Firestore ---
      const productRef = doc(db, 'products', product.id); // Assuming 'products' is your collection name
      const newStock = product.stock - totalOrderedQuantity;

      await updateDoc(productRef, {
        stock: newStock
      });
      // --- End Update Product Stock ---


      const now = new Date();
      const calculatedProductsTotal = calculateProductsTotal(); // Recalculate
      const calculatedDeliveryFee = deliveryFee; // Use state
      const calculatedGrandTotal = calculatedProductsTotal + calculatedDeliveryFee;

      const itemsForFirestore = data.orderItems.map(item => ({
        productId: product.id, productName: product.name,
        size: item.size, color: item.color,
        quantity: Number(item.quantity) || 0, price: product.price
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
        createdAtFormatted: now.toLocaleString('fr-FR', { /* format */ }),
        serverTimestamp: serverTimestamp()
      };

      const ordersRef = collection(db, 'orders');
      const docRef: DocumentReference = await addDoc(ordersRef, fullOrderDataForFirestore);
      const firestoreDocId = docRef.id;

      const pdfData: OrderDataForPDF = {
        orderId: firestoreDocId,
        items: fullOrderDataForFirestore.items.map(item => ({
          name: item.productName, size: item.size, color: item.color,
          quantity: item.quantity, price: item.price,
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

    } catch (error) {
      console.error('Error submitting order or updating stock:', error);
      // Use translation key for the error message
      alert(t('orderFormSubmissionError')); // Still use alert for general submission errors
    } finally {
      setIsSubmitting(false);
    }
  };
  // --- End onSubmit ---

  // --- Success Modal ---
  if (orderSuccess && orderDataForPDF) {
    return (
      <>
        <main className="container mx-auto py-12 px-4 flex items-center justify-center" style={{ minHeight: 'calc(100vh - 200px)' }}>
          <div className="bg-white rounded-lg p-6 md:p-8 max-w-md w-full text-center shadow-xl border border-green-200">
            <CheckCircle className="h-12 w-12 md:h-16 md:w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl md:text-2xl font-semibold mb-3">{t('orderFormSuccessTitle', 'Order Placed Successfully!')}</h2>
            <p className="mb-5 text-gray-600 text-sm md:text-base">{t('orderFormSuccessInfo', 'We will contact you shortly to confirm your order details.')}</p>
            <Button onClick={() => navigate('/')} className="w-full">
              {t('orderFormSuccessHomeButton', 'Return to Homepage')}
            </Button>
          </div>
        </main>
      </>
    );
  }

  // --- Main Form Render ---
  return (
    <div className="bg-white p-6 rounded-md shadow-sm">
      {/* Use translation key */}
      <Button type="button" variant="ghost" onClick={onBack} className="mb-4"> {t('orderFormGoBack')} </Button>
      {/* Use translation key with interpolation */}
      <h2 className="text-2xl font-playfair font-semibold mb-4">{t('orderFormTitle', { productName: product.name })}</h2>

      {/* Product Info Reference */}
      <div className="mb-6 p-4 bg-tulip-blush/10 rounded-md text-sm">
        <div className="flex justify-between items-center mb-1">
          <span className="font-medium">{product.name}</span>
          {/* Use translation key */}
          <span className="font-medium">{(product.price ?? 0).toFixed(2)} DA {t('orderFormUnitPrice')}</span>
        </div>
        {/* Display available stock */}
        <div className="flex justify-between items-center text-xs text-gray-600">
           {/* Use translation key */}
          <span>{t('availableStock')}</span>
          <span className="font-medium">{product.stock}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* --- Order Items List --- */}
        <div className="space-y-4 border p-4 rounded-md bg-gray-50/50">
          {/* Use translation key */}
          <Label className="text-lg font-semibold text-gray-800">{t('orderFormConfigureItemsTitle')}</Label>
          {fields.map((item, index) => (
            <div key={item.id} className="flex flex-col md:flex-row items-start md:items-end gap-3 border-b border-gray-200 pb-4">
              {/* Size Select */}
              <div className='flex-grow w-full md:w-auto md:flex-basis-1/3'>
                {/* Use translation key */}
                <Label htmlFor={`orderItems.${index}.size`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelSize')}</Label>
                <Controller name={`orderItems.${index}.size`} control={control} rules={{ required: t('orderFormErrorSizeRequired') }} render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    {/* Use translation key */}
                    <SelectTrigger className="input-field h-9 text-sm bg-white"><SelectValue placeholder={t('orderFormPlaceholderSize')} /></SelectTrigger>
                    <SelectContent>{(product.availableSizes ?? []).map((size) => (<SelectItem key={size} value={size}>{size}</SelectItem>))}</SelectContent>
                  </Select>
                )} />
                {errors.orderItems?.[index]?.size && <p className="text-red-500 text-xs mt-1">{errors.orderItems[index]?.size?.message}</p>}
              </div>
              {/* Color Select */}
              <div className='flex-grow w-full md:w-auto md:flex-basis-1/3'>
                {/* Use translation key */}
                <Label htmlFor={`orderItems.${index}.color`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelColor')}</Label>
                {(product.colors && product.colors.length > 0) ? (
                  <Controller name={`orderItems.${index}.color`} control={control} rules={{ required: t('orderFormErrorColorRequired') }} render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      {/* Use translation key */}
                      <SelectTrigger className="input-field h-9 text-sm bg-white"><SelectValue placeholder={t('orderFormPlaceholderColor')} /></SelectTrigger>
                      <SelectContent>{(product.colors ?? []).map((colorName) => (<SelectItem key={colorName} value={colorName}>{colorName}</SelectItem>))}</SelectContent>
                    </Select>
                  )} />
                ) : ( /* Use translation key */ <p className="text-xs text-gray-500 pt-4 italic">{t('orderFormNoProductColors')}</p>)}
                {errors.orderItems?.[index]?.color && <p className="text-red-500 text-xs mt-1">{errors.orderItems[index]?.color?.message}</p>}
              </div>
              {/* Quantity */}
              <div className='w-full md:w-auto'>
                {/* Use translation key */}
                <Label htmlFor={`orderItems.${index}.quantity`} className="text-xs font-medium text-gray-700 mb-1 block">{t('orderFormLabelQuantity')}</Label>
                <div className="flex items-center">
                  <Button type="button" variant="outline" size="icon" className="border-tulip-blush h-9 w-9 bg-white" onClick={() => setValue(`orderItems.${index}.quantity`, Math.max(1, (Number(getValues(`orderItems.${index}.quantity`)) || 0) - 1))}> <Minus size={14} /> </Button>
                  <Controller name={`orderItems.${index}.quantity`} control={control} defaultValue={1} rules={{ required: true, min: 1 }} render={({ field }) => (<Input {...field} type="number" min="1" className="w-12 h-9 text-center mx-1 input-field bg-white" onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)} />)} />
                  <Button type="button" variant="outline" size="icon" className="border-tulip-blush h-9 w-9 bg-white" onClick={() => setValue(`orderItems.${index}.quantity`, (Number(getValues(`orderItems.${index}.quantity`)) || 0) + 1)}> <Plus size={14} /> </Button>

                </div>
                {/* Use translation key */}
                {errors.orderItems?.[index]?.quantity && <p className="text-red-500 text-xs mt-1">{t('orderFormErrorQuantityMin')}</p>}
              </div>
              {/* Remove Button (No text to translate) */}
              <div className="ml-auto flex-shrink-0 self-center md:self-end">
                {fields.length > 1 && (<Button type="button" variant="ghost" size="icon" className="text-red-500 hover:bg-red-100 h-9 w-9" onClick={() => remove(index)}> <Trash2 size={16} /> </Button>)}

              </div>
            </div>
          ))}
          {/* Use translation key */}
          <Button type="button" variant="outline" onClick={addNewItem} className="mt-3 text-sm border-dashed border-gray-400 text-gray-600 hover:bg-gray-100"> <Plus size={16} className="mr-1" /> {t('orderFormAddItemButton')} </Button>
        </div>
        {/* --- End Order Items --- */}

        {/* --- Customer and Address Info --- */}
        <div className="space-y-4 border p-4 rounded-md">
          {/* Use translation key */}
          <Label className="text-lg font-semibold text-gray-800">{t('orderFormContactAddressTitle')}</Label>
          <div>
            {/* Use translation key */}
            <Label htmlFor="customerName">{t('orderFormLabelFullName')}</Label>
            {/* Use translation key */}
            <Input id="customerName" {...register("customerName", { required: t('orderFormErrorFullNameRequired') })} placeholder={t('orderFormPlaceholderFullName')} />
            {errors.customerName && <p className="text-red-500 text-sm mt-1">{errors.customerName.message}</p>}
          </div>
          <div>
            {/* Use translation key */}
            <Label htmlFor="phoneNumber">{t('orderFormLabelPhone')}</Label>
            {/* Use translation key */}
            <Input id="phoneNumber" type="tel" {...register("phoneNumber", { required: t('orderFormErrorPhoneRequired'), pattern: { value: /^[0-9]{10}$/, message: t('orderFormErrorPhonePattern') } })} placeholder={t('orderFormPlaceholderPhone')} />
            {errors.phoneNumber && <p className="text-red-500 text-sm mt-1">{errors.phoneNumber.message}</p>}
          </div>
          {/* Address Selects */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              {/* Use translation key */}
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
              {/* Use translation key */}
              <Label htmlFor="daira">{t('orderFormLabelDaira')}</Label>
              <Controller name="daira" control={control} rules={{ required: t('orderFormErrorDairaRequired') }} render={({ field }) => (<Select value={field.value} onValueChange={(value) => { field.onChange(value); setSelectedDaira(value); setValue('commune', ''); }} disabled={!selectedWilaya}> <SelectTrigger className="input-field"><SelectValue placeholder="Select Daira" /></SelectTrigger> <SelectContent>{dairas.map((d) => (<SelectItem key={d.name} value={d.name}>{d.name_ascii} - {d.name}</SelectItem>))}</SelectContent> </Select>)} />
              {errors.daira && <p className="text-red-500 text-sm mt-1">{errors.daira.message}</p>}
            </div>
            <div>
              {/* Use translation key */}
              <Label htmlFor="commune">{t('orderFormLabelCommune')}</Label>
              <Controller name="commune" control={control} rules={{ required: t('orderFormErrorCommuneRequired') }} render={({ field }) => (<Select value={field.value} onValueChange={field.onChange} disabled={!selectedDaira}> <SelectTrigger className="input-field"><SelectValue placeholder="Select Commune" /></SelectTrigger> <SelectContent>{communes.map((c) => (<SelectItem key={c.name} value={c.name}>{c.name_ascii} - {c.name}</SelectItem>))}</SelectContent> </Select>)} />
              {errors.commune && <p className="text-red-500 text-sm mt-1">{errors.commune.message}</p>}
            </div>
          </div>
        </div>
        {/* --- End Customer and Address --- */}

        {/* --- Payment Method --- */}
        <div className="space-y-2 border p-4 rounded-md">
          {/* Use translation key */}
          <Label className="text-lg font-semibold text-gray-800">{t('orderFormPaymentMethodTitle')}</Label>
          <Controller name="paymentMethod" control={control} rules={{ required: t('orderFormErrorPaymenMethodRequired') }} render={({ field }) => (
            <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-col sm:flex-row gap-4 pt-2" >
              <Label className={`...`}>
                <RadioGroupItem value="CCP" id="del-home" />
                {/* Use translation key */}
                <span className='pl-1'>{t('orderFormPaymentMethodCcp')}</span>
              </Label>
              <Label className={`...`}>
                <RadioGroupItem value="BaridiMob" id="del-desk" />
                {/* Use translation key */}
                <span className='pl-1'>{t('orderFormPaymentMethodCard')}</span>
              </Label>
              <Label className={`...`}>
                <RadioGroupItem value="On delivery" id="del-desk" />
                {/* Use translation key */}
                <span className='pl-1'>{t('orderFormPaymentMethodCash')}</span>
              </Label>
            </RadioGroup>
          )} />
          {errors.paymentMethod && <p className="text-red-500 text-sm mt-1">{errors.paymentMethod.message}</p>}
          {/* Use translation key */}
          {<p className="text-xs text-gray-500 mt-1">{t('orderFormPaymentMethodInfo')}</p>}
        </div>
        <div className="space-y-2 border p-4 rounded-md">
          {/* Use translation key */}
          <Label className="text-lg font-semibold text-gray-800">{t('orderFormDeliveryMethodTitle')}</Label>
          <Controller name="deliveryMethod" control={control} rules={{ required: t('orderFormErrorDeliveryMethodRequired') }} render={({ field }) => (
            <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-col sm:flex-row gap-4 pt-2" >
              <Label className={`...`}>
                <RadioGroupItem value="home" id="del-home" disabled={!watchedWilayaCode} />
                {/* Use translation key */}
                <span className='pl-1'>{t('orderFormDeliveryMethodHome')}</span>
              </Label>
              <Label className={`...`}>
                <RadioGroupItem value="desk" id="del-desk" disabled={!watchedWilayaCode} />
                {/* Use translation key */}
                <span className='pl-1'>{t('orderFormDeliveryMethodDesk')}</span>
              </Label>
            </RadioGroup>
          )} />
          {errors.deliveryMethod && <p className="text-red-500 text-sm mt-1">{errors.deliveryMethod.message}</p>}
          {/* Use translation key */}
          {!watchedWilayaCode && <p className="text-xs text-gray-500 mt-1">{t('orderFormDeliveryMethodInfo')}</p>}
        </div>
        {/* --- End Delivery Method --- */}

        {/* --- Order Summary --- */}
        <div className="bg-tulip-blush/10 p-4 rounded-md my-4 space-y-2 border border-tulip-blush/30">
          {/* Use translation key */}
          <h3 className="text-md font-semibold mb-3 text-gray-800">{t('orderFormSummaryTitle')}</h3>
          <div className="flex justify-between items-center text-sm">
            {/* Use translation key */}
            <span className="text-gray-600">{t('orderFormSummaryProducts')}</span>
            <span className="font-medium">{productsTotal.toFixed(2)} DA</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            {/* Use translation key */}
            <span className="text-gray-600">{t('orderFormSummaryDeliveryFee')}</span>
            <span className="font-medium">
              {/* Use translation key */}
              {watchedDeliveryMethod && watchedWilayaCode ? `${deliveryFee.toFixed(2)} DA` : t('orderFormSummaryPlaceholderFee')}
            </span>
          </div>
          <div className="flex justify-between items-center border-t border-tulip-blush/50 pt-2 mt-2">
            {/* Use translation key */}
            <span className="font-bold text-gray-800">{t('orderFormSummaryTotal')}</span>
            <span className="font-bold text-xl text-tulip-charcoal">{grandTotal.toFixed(2)} DA</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            {/* Use translation key */}
            <span className="text-gray-600">{t('orderFormSummaryDeliveryTime')}</span>
          </div>
        </div>
        {/* --- End Order Summary --- */}

        {/* Stock Error Message */}
        {stockErrorMessage && (
          <p className="text-red-500 text-sm text-center mt-2">{t('stockErrorMessage')}</p>
        )}

        {/* Submit Button */}
        <Button type="submit" className="w-full py-3 text-base bg-tulip-charcoal hover:bg-tulip-charcoal/90" disabled={isSubmitting}>
          {/* Use translation keys */}
          {isSubmitting ? t('orderFormSubmittingButton') : t('orderFormSubmitButton')}
        </Button>
      </form>
    </div>
  );
};

export default OrderForm;
