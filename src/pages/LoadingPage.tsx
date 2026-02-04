import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '@/lib/firebase'; // Assuming firebase config is here
import { collection, getDocs } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';
import { type Product } from '@/components/customer/ProductCard'; // Import Product type
import { Loader2 } from 'lucide-react'; // Import Loader for visual feedback

const LoadingPage = () => {
 const navigate = useNavigate();
 const { t } = useTranslation();
 const [error, setError] = useState<string | null>(null);
 const [isFetching, setIsFetching] = useState(true); // State to track fetching

 useEffect(() => {
  const initializeAndFetch = async () => {
   setIsFetching(true); // Start fetching
   setError(null); // Reset error on new attempt

   try {
    console.log("LoadingPage: Fetching products from Firestore...");
    const productsRef = collection(db, 'products');
    const snapshot = await getDocs(productsRef);
    const productsList = snapshot.docs.map(doc => {
     const data = doc.data();
     // Ensure data mapping matches the Product type structure
     return {
      id: doc.id,
      name: data.name || 'Unnamed Product',
      price: typeof data.price === 'number' ? data.price : 0,
      stock: typeof data.stock === 'number' ? data.stock : 0,
      images: Array.isArray(data.images) ? data.images : [],
      category: data.category || 'Uncategorized',
      description: data.description || '',
      availableSizes: Array.isArray(data.availableSizes) ? data.availableSizes : [],
      colors: Array.isArray(data.colors) ? data.colors : [],
     } as Product;
    });

    console.log(`LoadingPage: Fetched ${productsList.length} products. Replacing data in localStorage...`);
    // Store fetched data in localStorage, replacing any existing data
    // localStorage.setItem('productsData', JSON.stringify(productsList));

    console.log("LoadingPage: Data stored. Redirecting to /home...");
    // Redirect to the home page after successful fetch and store
    navigate('/home', { replace: true }); // Use replace to avoid history entry for loading page

   } catch (err) {
    console.error('LoadingPage: Error fetching or storing products:', err);
    setError(t('errorLoadingProducts', 'Failed to load product data. Please try again later.'));
    setIsFetching(false); // Stop fetching indicator on error
   }
   // No finally block needed to set fetching to false, as navigation occurs on success
  };

  // Always call the fetch function when the component mounts
  initializeAndFetch();

 }, [navigate, t]); // Add dependencies

 return (
  <div className="fixed inset-0 bg-white flex flex-col items-center justify-center z-50">
   {/* Logo Display */}
   <img
      src="/logo.png" // <-- MAKE SURE THIS PATH IS CORRECT
      alt={t('loadingLogoAlt', 'Loading Logo')}
      className={`w-32 h-auto ${isFetching ? 'animate-pulse' : ''}`} // Pulse only while fetching
      onError={(e) => {
       const target = e.target as HTMLImageElement;
       target.onerror = null;
       target.src = `https://placehold.co/128x128/ffffff/cccccc?text=Logo`;
       target.alt = t('loadingPlaceholderAlt', 'Loading...');
      }}
    />

    {/* Loading Indicator */}
    {isFetching && (
      <Loader2 className="h-8 w-8 animate-spin text-gray-500 mt-4" />
    )}

    {/* Error Message Display */}
    {error && (
      <div className="mt-4 text-center text-red-600 bg-red-50 p-3 rounded-md max-w-sm">
        <p>{error}</p>
        {/* Optional: Add a button to retry fetching */}
        {/* <button
          onClick={initializeAndFetch} // This needs initializeAndFetch to be defined outside useEffect or passed differently
          className="mt-2 px-4 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          {t('retry', 'Retry')}
        </button> */}
      </div>
    )}
  </div>
 );
};

export default LoadingPage;
