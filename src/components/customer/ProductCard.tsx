// src/components/customer/ProductCard.tsx (Adjust path if needed)

import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button'; // Adjust path if needed
import { useTranslation } from 'react-i18next'; // Import the hook

// Updated Product type definition
export type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  images?: string[]; // USE images array (base64 or URL)
  category: string;
  description?: string;
  availableSizes?: string[];
  colors?: string[];
};

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { t } = useTranslation();



  // Helper to format price
  const formatPrice = (price: number) => {
    return `${(price ?? 0).toFixed(2)} DA`;
  };

  // Get the first image URL or a placeholder
  const displayImage = (product?.images && product.images.length > 0)
    ? product.images[0]
    : '/placeholder-image.png';



  return (
    <div className="group relative bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 flex flex-col"> {/* Added flex flex-col */}
      {/* Image Container - Adjusted height logic if needed */}
      {/* Using aspect-ratio is often better for responsive image containers */}
      <div className="h-100 w-full relative overflow-hidden bg-gray-100"> {/* Changed back to aspect-square for consistent shape */}
        <img
          src={displayImage}
          alt={product?.name ?? 'Product image'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = '/placeholder-image.png';
          }}
        />
      </div>

      {/* --- Content Area --- */}
      {/* Added flex-grow to make this area take remaining space */}
      <div className="p-3 md:p-4 space-y-1 md:space-y-2 flex flex-col flex-grow"> {/* Adjusted padding and spacing */}

        {/* Product name */}
        {/* MODIFIED: Reduced text size on mobile, allowed wrapping */}
        <h3
          className="text-base md:text-lg font-semibold text-tulip-charcoal line-clamp-2 md:line-clamp-1" // Use line-clamp-2 on mobile, 1 on desktop
          title={product?.name}
          style={{ minHeight: '2.5em' }} // Approx height for 2 lines to prevent jumpiness
        >
          {product?.name ?? 'Unnamed Product'}
        </h3>

        {/* Category */}
        {/* MODIFIED: Reduced text size on mobile */}
        <p className="text-xs md:text-sm text-tulip-charcoal/70">{product?.category ?? 'N/A'}</p>

        {/* Price */}
        {/* MODIFIED: Reduced text size on mobile */}
        <p className="text-lg md:text-xl font-bold text-tulip-charcoal">
          {formatPrice(product?.price)}
        </p>

        {/* Button */}
        {/* Added mt-auto to push button to bottom */}
        <div className="pt-2 mt-auto">
          {product?.id && (
            <> {/* Use a fragment to return one element */}
              {product.stock > 0 ? (
                
                <Link to={`/product/${product.id}`}>
                  <Button className="w-full bg-tulip-charcoal hover:bg-tulip-charcoal/90 text-sm py-2 md:text-base md:py-2.5">
                    {t('productCardSeeDetails')}
                  </Button>
                </Link>
              ) : (
                
                <div className="text-center py-2 px-4 border border-gray-300 rounded-md bg-gray-100 text-gray-500 font-medium text-sm md:text-base">
                  {t('outOfStock')}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {/* --- End Content Area --- */}
    </div>
  );
};

export default ProductCard; 