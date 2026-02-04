import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // Import useNavigate
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SearchBar from '@/components/customer/SearchBar';
import ProductGrid from '@/components/customer/ProductGrid';
import { Button } from '@/components/ui/button';
import { type Product } from '@/components/customer/ProductCard';

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react'; 
import { toast } from "sonner"; 

const Index = () => {
  const { t } = useTranslation();
  const navigate = useNavigate(); // Initialize navigate hook

  const [products, setProducts] = useState<Product[]>([]);
  const [searchResults, setSearchResults] = useState<Product[] | null>(null);
  // Loading state for the initial data load (from localStorage or first fetch)
  const [loading, setLoading] = useState(true);
  // Error state for initial data load failure
  const [error, setError] = useState<string | null>(null);
  const [newArrivalImage, setNewArrivalImage] = useState<string | null>(null);
  // State to indicate if background fetch is happening (optional, for subtle UI indicator)
  // const [isBackgroundFetching, setIsBackgroundFetching] = useState(false);


  useEffect(() => {
    const fetchNewArrivalImage = async () => {
      try {
        const docRef = doc(db, 'new-arrival', 's6xV010Z8pFkuCCXz0bg'); 
        const snapshot = await getDoc(docRef);

        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data && data.image) {
            setNewArrivalImage(data.image); // Set the image from Firestore
          }
        } else {
          console.error('Document does not exist in the "new-arrival" collection.');
          setError('Failed to fetch the new arrival image. Document not found.');
        }
      } catch (err) {
        console.error('Error fetching new arrival image:', err);
        setError('Failed to fetch the new arrival image.');
      }
    };

    fetchNewArrivalImage();
  }, []);


  useEffect(() => {
  // Function to fetch products from Firestore (used for initial load fallback and background fetch)
  const fetchProductsFromFirestore = async (isInitialFetch: boolean = false) => {
    try {
    console.log(`HomePage (/home): ${isInitialFetch ? 'Initial' : 'Background'} fetching products from Firestore...`);
    // if (!isInitialFetch) setIsBackgroundFetching(true); // Start background indicator

    const productsRef = collection(db, 'products');
    const snapshot = await getDocs(productsRef);
    const latestProductsList: Product[] = snapshot.docs.map(doc => {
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

    setProducts(latestProductsList); // <-- ADD THIS LINE

    // const storedDataString = localStorage.getItem('productsData');
    const latestDataString = JSON.stringify(latestProductsList);

    // Compare fetched data with stored data
    // if (storedDataString !== latestDataString) {
    //   console.log("HomePage (/home): Data mismatch. Updating localStorage and state.");
    //   localStorage.setItem('productsData', latestDataString);
    //   setProducts(latestProductsList); // Update state to trigger re-render
    //   // Optional: Show a toast notification if data was updated in background
    // }

    // Clear error if fetch was successful (handles case where localStorage failed but fetch succeeded)
    setError(null);

    } catch (err) {
    console.error('HomePage (/home): Error during fetch:', err);
    if (isInitialFetch) {
      // Only set error state if this was the initial fetch and it failed
      setError(t('errorLoadingProducts', 'Failed to load product data. Please try again later.'));
    }
    } finally {
    if (isInitialFetch) {
      setLoading(false); // Ensure loading is false after initial fetch attempt
    }
    // if (!isInitialFetch) setIsBackgroundFetching(false); // Stop background indicator
    }
  };

  // --- Initial Load Logic ---
  // Always fetch products from Firestore on mount
  fetchProductsFromFirestore(true).finally(() => setLoading(false));

  // Add dependencies: navigate, t
  }, [navigate, t]);

  // handleSearch logic remains the same
  const handleSearch = (query: string) => {
  if (!query.trim()) {
    setSearchResults(null); return;
  }
  const lowerQuery = query.toLowerCase();
  const results = products.filter(product =>
    product.name.toLowerCase().includes(lowerQuery) ||
    product.category.toLowerCase().includes(lowerQuery)
  );
  setSearchResults(results);
  };

  const displayedProducts = searchResults !== null ? searchResults : products;

  // --- Initial Loading State for this Page ---
  // This handles the brief moment while useEffect runs and reads localStorage
  if (loading) {
  return (
    // Maintain layout consistency during load
    <>
    <Navbar />
    <main className="flex items-center justify-center min-h-[calc(100vh-160px)]"> {/* Adjust min-height based on Navbar/Footer */}
      <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
    </main>
    <Footer />
    </>
  );
  }

  // --- Error State for this Page ---
  // This handles errors during localStorage reading/parsing or initial fetch failure
  if (error) {
  return (
    // Render Navbar and Footer even on error for consistent layout
    <>
    <Navbar />
    <main className="flex items-center justify-center py-20 px-4 min-h-[calc(100vh-160px)]"> {/* Adjust min-height */}
      <div className="text-center text-red-600 bg-red-50 p-6 rounded-md shadow max-w-md">
        <h2 className="text-xl font-semibold mb-2">{t('errorTitle', 'An Error Occurred')}</h2>
        <p className="mb-4">{error}</p>
        <Button
          onClick={() => {
            console.log("HomePage (/home): Clearing localStorage and redirecting to / due to error.");
            // localStorage.removeItem('productsData'); // Clear potentially bad data
            navigate('/'); // Go back to loading page to refetch
          }}
          variant="destructive" // Use destructive variant for error action
        >
          {t('tryAgain', 'Reload Data')}
        </Button>
      </div>
    </main>
    <Footer />
    </>
  );
  }

  // --- Main Page Content (Rendered if loading is false and no error) ---
  // This part remains largely the same as your original UI
  return (
  <>
    <Navbar />

    <main>
    {/* Hero Section */}
    <div className="relative">
      <img src="banner.jpg" alt={t('heroBackgroundAlt', 'Background')} className="absolute inset-0 w-full h-full object-cover z-0" />
      <section className="relative bg-[#333333]/40 py-20 px-4 z-10">
      <div className="container mx-auto text-center">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-didot-italic mb-6 text-black font-bold animate-fade-in">
        {t('heroTitle', 'Welcome to Our Store')}
        </h1>
        <p className="text-xl md:text-2xl font-didot-italic text-black mb-8 max-w-2xl mx-auto">
        {t('heroSubtitle', 'Discover our curated selection of products.')}
        </p>
        <Link to="/catalogue">
        <Button className="btn-primary text-lg py-6 px-8 bg-black/60">
          {t('heroButton', 'Shop Now')}
        </Button>
        </Link>
      </div>
      </section>
    </div>

    {/* Search Section */}
    <section className="py-12 px-2 sm:px-4 bg-white">
      <div className="container mx-auto">
      <h2 className="text-2xl md:text-3xl font-playfair font-semibold mb-8 text-center">{t('searchTitle', 'Find Your Product')}</h2>
      <SearchBar onSearch={handleSearch} />
      {searchResults !== null && (
        <div className="mt-4 text-center">
        <p className="text-tulip-charcoal/70">
          {searchResults.length === 0
           ? t('searchNoResults', 'No results found.')
           : t('searchResultsCount', { count: searchResults.length }, `Found ${searchResults.length} results.`)
          }
        </p>
        </div>
      )}
      </div>
    </section>

    {/* Responsive Image/Text Section - Now a Card on larger screens */}
    {/* Default (mobile): Centered image */}
    {/* Medium screens and up (md:): Card layout with image on left, text on right */}
    <section className='py-12 px-4'>
      <div className='container mx-auto'>
        {/* Mobile Layout: Centered Image */}
        <div className='flex flex-col items-center justify-center md:hidden'> {/* Hidden on md and up */}
          {newArrivalImage ? (
            <img
              src={newArrivalImage}
              alt="New Arrival"
              className="max-w-full h-auto rounded-lg shadow-lg"
            />
          ) : (
            <div className="absolute inset-0 w-full h-full bg-gray-200 z-0"></div>
          )}
        </div>

        {/* Desktop/Tablet Layout: Card with Image on Left, Text on Right */}
        <div className='hidden md:flex items-center bg-white rounded-lg shadow-lg overflow-hidden'> {/* Hidden on mobile, flex on md+ */}
          {/* Image Container - Fixed height, takes portion of width */}
          <div className="w-full md:w-1/2 flex-shrink-0"> {/* flex-shrink-0 prevents shrinking */}
            <img
              src="/newarrival.jpg" // Replace with your image URL
              alt="New Arrival" // Provide a meaningful alt text
              className="w-full h-80 object-cover" // Fixed height, covers container
            />
          </div>

          {/* Text Container - Takes remaining width */}
          <div className="w-full md:w-1/2 p-8"> {/* Added padding */}
            <h2 className="text-2xl md:text-3xl font-playfair font-semibold mb-4">
              Discover Our Latest Arrivals
            </h2>
            <p className="text-base text-gray-700 leading-relaxed mb-6"> {/* Adjusted text size */}
              Explore the newest additions to our collection. Fresh styles and must-have pieces are here to elevate your wardrobe. Shop now and be the first to wear the latest trends!
            </p>
            <Link to="/catalogue">
              <Button className="btn-primary text-md py-3 px-6">
                Shop New Arrivals
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>


    {/* Product Grid Section */}
    <section className="py-12 px-2 sm:px-4">
      <div className="container mx-auto">
      {/* The ProductGrid now receives data loaded from localStorage */}
      {/* Ensure products array is not empty before rendering grid, or handle empty state in ProductGrid */}
      {products.length > 0 ? (
        <ProductGrid
          products={displayedProducts} // Use the state variable holding parsed data
          title={t(searchResults !== null ? 'productGridTitleResults' : 'productGridTitlePopular', searchResults !== null ? 'Search Results' : 'Popular Products')}
        />
      ) : (
        // Optional: Display a message if products array is empty after loading (should ideally not happen if redirect works)
        <div className="text-center text-gray-500">
          <p>{t('noProductsAvailable', 'No products to display at the moment.')}</p>
        </div>
      )}
      </div>
    </section>
    </main>

    <Footer />
  </>
  );
};

export default Index;
