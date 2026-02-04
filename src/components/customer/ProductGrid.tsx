// src/components/customer/ProductGrid.tsx

import React from 'react';
// Ensure Product type imported here also expects 'images' array
import ProductCard, { type Product } from './ProductCard'; // Adjust path if needed
import { useTranslation } from 'react-i18next'; // Import useTranslation

interface ProductGridProps {
  products: Product[]; // Expects products with 'images' array
  title?: string;
}

const ProductGrid: React.FC<ProductGridProps> = ({ products, title }) => {
  // Initialize hook to translate the "No products" message
  const { t } = useTranslation();

  return (
    <div className="py-8">
      {title && (
        <h2 className="text-2xl md:text-3xl font-playfair font-semibold mb-6 text-center">{title}</h2>
      )}

      {/* Check for products */}
      {products && products.length > 0 ? (
        // --- MODIFIED: Responsive Gap ---
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
        {/*
           - grid-cols-2: Default is 2 columns (Mobile).
           - sm:grid-cols-2: Stays 2 columns on small screens.
           - md:grid-cols-3: Becomes 3 columns on medium screens.
           - lg:grid-cols-4: Becomes 4 columns on large screens.
           - gap-2: Default gap is smaller (Mobile).
           - md:gap-4: Gap increases on medium screens and up.
        */}
        {/* --- End MODIFICATION --- */}

          {products.map((product) => (
             // Add a check for product existence before rendering card
            product && product.id ? (
               <ProductCard key={product.id} product={product} />
            ) : null // Don't render card if product or id is missing
          ))}
        </div>
      ) : (
        // Display message if no products were passed or array is empty
        <div className='text-center text-gray-500 py-10'>
            {/* Use translation key for the message */}
            <p>{t('productGridNoProducts', 'No products to display in this section.')}</p>
            {/* Fallback text 'No products...' is provided if key isn't found */}
        </div>
      )}
    </div>
  );
};

export default ProductGrid;