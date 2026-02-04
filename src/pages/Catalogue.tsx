import React, { useState, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar'; // Adjust path if needed
import Footer from '@/components/layout/Footer'; // Adjust path if needed
import SearchBar from '@/components/customer/SearchBar'; // Adjust path if needed
import ProductGrid from '@/components/customer/ProductGrid'; // Adjust path if needed
import { Button } from '@/components/ui/button'; // Adjust path if needed
// Import the updated Product type from ProductCard
import { type Product } from '@/components/customer/ProductCard'; // Adjust path if needed
import { db } from '@/lib/firebase'; // Adjust path if needed
import { collection, getDocs } from 'firebase/firestore';
import { useTranslation } from 'react-i18next'; // Import the hook
import { Loader2 } from 'lucide-react'; // Import Loader
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner"; // Import toast for notifications

const Catalogue = () => {
  const { t } = useTranslation(); // Initialize hook
  const navigate = useNavigate();

  // Use the updated Product type for state
  const [products, setProducts] = useState<Product[]>([]);
  const [searchResults, setSearchResults] = useState<Product[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // loading state for the initial data load (from localStorage or first fetch)
  const [loading, setLoading] = useState(true);
  // error state for initial data load failure
  const [error, setError] = useState<string | null>(null);
  // State to indicate if background fetch is happening (optional, for subtle UI indicator)
  // const [isBackgroundFetching, setIsBackgroundFetching] = useState(false);


  useEffect(() => {
    // Function to fetch products from Firestore (used for initial load fallback and background fetch)
    const fetchProductsFromFirestore = async (isInitialFetch: boolean = false) => {
      try {
        console.log(`Catalogue: ${isInitialFetch ? 'Initial' : 'Background'} fetching products from Firestore...`);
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
        //   console.log("Catalogue: Data mismatch. Updating localStorage and state.");
        //   localStorage.setItem('productsData', latestDataString);
        //   setProducts(latestProductsList); // Update state to trigger re-render
        //   // Optional: Show a toast notification if data was updated in background
        // }
        // Clear error if fetch was successful (handles case where localStorage failed but fetch succeeded)
        setError(null);

      } catch (err) {
        console.error('Catalogue: Error during fetch:', err);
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
    console.log("Catalogue: Component mounted. Attempting initial load from localStorage...");
    setError(null); // Reset error on mount/rerun
    setLoading(true); // Assume loading initially

    // const storedData = localStorage.getItem('productsData');

    // if (storedData) {
    //   try {
    //     console.log("Catalogue: Found data in localStorage. Parsing...");
    //     const parsedProducts: Product[] = JSON.parse(storedData);
    //
    //     if (Array.isArray(parsedProducts)) {
    //       setProducts(parsedProducts);
    //       console.log(`Catalogue: Successfully loaded ${parsedProducts.length} products from localStorage.`);
    //       setLoading(false); // Initial load complete, show data
    //       // Start background fetch after initial load
    //       fetchProductsFromFirestore(false); // Not an initial fetch (background)
    //     } else {
    //       // Handle case where parsed data is not an array
    //       console.error("Catalogue: Parsed data from localStorage is not an array.");
    //       throw new Error("Parsed data is not an array.");
    //     }
    //   } catch (err) {
    //     console.error('Catalogue: Error reading or parsing data from localStorage:', err);
    //     setError(t('errorLoadingFromStorage', 'Failed to load product data from cache. Attempting fresh fetch...'));
    //     localStorage.removeItem('productsData'); // Clear potentially corrupted data
    //     // Fallback: Attempt a fresh fetch if localStorage fails
    //     fetchProductsFromFirestore(true).finally(() => setLoading(false)); // Ensure loading is false after fetch attempt
    //   }
    // } else {
      // If no data in localStorage, perform a blocking initial fetch
      console.warn("Catalogue: No 'productsData' found in localStorage. Performing initial fetch.");
      fetchProductsFromFirestore(true).finally(() => setLoading(false)); // Ensure loading is false after fetch attempt
    // }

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

  // handleCategorySelect logic remains the same
  const handleCategorySelect = (category: string | null) => {
    setSelectedCategory(category === selectedCategory ? null : category);
  };

  // Filtering logic remains the same conceptually
  const categoryFiltered = selectedCategory
    ? products.filter(product => product.category === selectedCategory)
    : products;
  const displayedProducts = searchResults !== null
    ? searchResults.filter(product => !selectedCategory || product.category === selectedCategory)
    : categoryFiltered;


  // Get unique categories and add "All" translated option
  // Ensure category is not undefined/null before adding to Set
  const categories = [t('catalogueCategoryAll', 'All'), ...new Set(products.map(product => product.category).filter(Boolean))];

  // Determine Product Grid Title (logic remains the same)
  const getGridTitle = () => {
    if (searchResults !== null) return t('catalogueGridTitleResults', 'Search Results');
    if (selectedCategory) return t('catalogueGridTitleCategory', { category: selectedCategory }, `Products in ${selectedCategory}`);
    return t('catalogueGridTitleAll', 'All Products');
  };

  return (
    <>
      <Navbar />

      <main>
        {/* Header Section (Keep padding as is, or adjust if needed) */}
        <section className="bg-black py-16 px-4">
          <div className="container mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-playfair font-bold mb-6 text-white">
              {t('catalogueTitle', 'Our Catalogue')}
            </h1>
            <p className="text-xl text-white mb-8 max-w-2xl mx-auto">
              {t('catalogueSubtitle', 'Explore our collection of exquisite products.')}
            </p>
          </div>
        </section>

        {/* Search and Filter Section */}
        {/* --- MODIFIED: Responsive Padding --- */}
        <section className="py-8 px-2 sm:px-4 bg-white"> {/* px-2 default (mobile), px-4 on sm+ */}
          {/* --- End MODIFICATION --- */}
          <div className="container mx-auto">
            {/* Search Bar */}
            <div className="mb-8">
              <SearchBar onSearch={handleSearch} />
              {searchResults !== null && (
                <div className="mt-4 text-center">
                  <p className="text-tulip-charcoal/70">
                    {searchResults.length === 0
                      ? t('catalogueSearchNoResults', 'No results found.')
                      : t('catalogueSearchResultsCount', { count: searchResults.length }, `Found ${searchResults.length} results.`)}
                  </p>
                </div>
              )}
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-4 mb-8"> {/* Reduced mobile gap */}
              {categories.map((category) => {
                const isAllButton = category === t('catalogueCategoryAll', 'All');
                const isActive = isAllButton ? !selectedCategory : category === selectedCategory;
                return (
                  <Button
                    key={category}
                    variant={isActive ? "default" : "outline"}
                    size="sm" // Make buttons slightly smaller overall
                    className={`${isActive ? 'bg-tulip-charcoal/80 text-white' : 'border-tulip-blush hover:bg-tulip-blush/20'} px-3 text-xs sm:text-sm`} // Adjust padding/text size
                    onClick={() => handleCategorySelect(isAllButton ? null : category)}
                  >
                    {category}
                  </Button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Product Grid Section */}
        {/* --- MODIFIED: Responsive Padding --- */}
        <section className="py-12 px-2 sm:px-4">
          <div className="container mx-auto">
            {/* Show loading or error states */}
            {loading ? (
              <div className="text-center flex justify-center items-center h-64"> {/* Added h-64 for minimum height */}
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : error ? (
              // Show error message if fetching failed
              <div className="text-center text-red-500 bg-red-50 p-4 rounded-md">
                <p>{error}</p>
                {/* Optional: Add a retry button - needs a function to refetch */}
                {/* <Button onClick={() => window.location.reload()} variant="outline" size="sm" className="mt-2">Retry</Button> */}
              </div>
            ) : (
              // Show product grid if no error and not initially loading
              products.length > 0 ? (
                <ProductGrid
                  products={displayedProducts}
                  title={getGridTitle()}
                />
              ) : (
                // Message if no products are available after loading
                <div className="text-center text-gray-500">
                  <p>{t('noProductsAvailable', 'No products to display at the moment.')}</p>
                </div>
              )
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
};

export default Catalogue;
