// src/pages/AdminProducts.tsx (or appropriate path)

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout'; 
import ProductForm from '@/components/admin/ProductForm'; 
import { Button } from '@/components/ui/button'; 
import { Plus, Loader2 } from 'lucide-react';
import { db } from '@/lib/firebase'; 
import { collection, getDocs, doc, deleteDoc } from 'firebase/firestore';

import { type ProductSubmitData as ProductWithImages } from '@/components/admin/ProductForm'; 
import ConfirmationDialog from '@/components/ui/confirmation-dialog'; 

// Color mapping helper (needed for display)
const availableColorOptions = [
  { name: 'Red', value: '#FF0000', ringColor: 'ring-red-500' },
  { name: 'Blue', value: '#0000FF', ringColor: 'ring-blue-500' },
  { name: 'Yellow', value: '#FFFF00', ringColor: 'ring-yellow-400' }, // Adjusted for visibility
  { name: 'Green', value: '#008000', ringColor: 'ring-green-500' },
  { name: 'Orange', value: '#FFA500', ringColor: 'ring-orange-500' },
  { name: 'Purple', value: '#800080', ringColor: 'ring-purple-500' },
  { name: 'Pink', value: '#FFC0CB', ringColor: 'ring-pink-400' }, // Adjusted for visibility
  { name: 'Grona', value: '#A52A2A', ringColor: 'ring-amber-700' }, // Using Amber for contrast
  { name: 'Brown', value: '#964B00', ringColor: 'ring-amber-700' }, // Using Amber for contrast
  { name: 'Black', value: '#000000', ringColor: 'ring-gray-500' }, // Using Gray ring for Black
  { name: 'White', value: '#FFFFFF', ringColor: 'ring-gray-500' }, // Using Gray ring for White
  { name: 'Gray', value: '#808080', ringColor: 'ring-gray-400' }, // Lighter Gray ring
  
];
const getColorValue = (name: string): string | undefined => {
    return availableColorOptions.find(opt => opt.name === name)?.value;
}

// --- Component ---
const AdminProducts = () => {
  // Use the updated Product type that includes 'images' array
  const [products, setProducts] = useState<ProductWithImages[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithImages | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<ProductWithImages | null>(null);

  // Fetch products on component mount
  useEffect(() => {
    fetchProducts();
  }, []);

  // Function to fetch products from Firestore
  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const productsRef = collection(db, 'products');
      const querySnapshot = await getDocs(productsRef);
      // Map Firestore data to the ProductWithImages type
      const productsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || 'Unnamed Product',
          price: typeof data.price === 'number' ? data.price : 0,
          stock: typeof data.stock === 'number' ? data.stock : 0,
          category: data.category || 'Uncategorized',
          description: data.description || '',
          images: Array.isArray(data.images) ? data.images : [], // Ensure images is an array
          availableSizes: Array.isArray(data.availableSizes) ? data.availableSizes : [],
          colors: Array.isArray(data.colors) ? data.colors : [],
          // Include timestamps if they exist and are needed
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        } as ProductWithImages; // Assert the type
      });
      setProducts(productsData);
    } catch (err: any) {
      console.error('Error fetching products:', err);
      setError(`Failed to load products: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // --- Handlers ---
  const handleAddProduct = () => {
    setSelectedProduct(null);
    setIsFormOpen(true);
  };

  const handleEditProduct = (product: ProductWithImages) => {
    setSelectedProduct(product);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (product: ProductWithImages) => {
    setProductToDelete(product);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!productToDelete || !productToDelete.id) return;
    try {
      await deleteDoc(doc(db, 'products', productToDelete.id));
      setProducts(prevProducts => prevProducts.filter(p => p.id !== productToDelete.id));
      // Optional: Show success notification
    } catch (error) {
      console.error('Error deleting product:', error);
      setError('Error deleting product. Please try again.');
    } finally {
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteDialogOpen(false);
    setProductToDelete(null);
  };

  // Called when the ProductForm is submitted successfully
  const handleFormSubmit = (submittedData: ProductWithImages) => {
    setIsFormOpen(false);
    setSelectedProduct(null);
    fetchProducts(); // Refresh the list
  };

  // Called when the ProductForm is cancelled
  const handleFormCancel = () => {
    setIsFormOpen(false);
    setSelectedProduct(null);
  };
  // --- End Handlers ---

  // --- Render Logic ---
  return (
    <AdminLayout>
      <div className="space-y-6 p-4 md:p-6"> {/* Added padding */}
        {/* Header Section */}
        <div className="flex flex-wrap justify-between items-center gap-4"> {/* Added flex-wrap and gap */}
          <div>
            <h1 className="text-2xl font-playfair font-semibold mb-1">Product Management</h1>
            <p className="text-sm text-muted-foreground">
              Add, edit, and delete products from your store.
            </p>
          </div>
          <Button
            onClick={handleAddProduct}
            className="bg-tulip-charcoal text-white hover:bg-tulip-charcoal/90"
          >
            <Plus size={18} className="mr-2" />
            Add Product
          </Button>
        </div>

        {/* Form Modal */}
        {isFormOpen && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            {/* Modal content with overflow handling */}
            <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto"> {/* Increased max-w */}
              <h3 className="text-xl font-playfair font-medium mb-4">
                {selectedProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <ProductForm
                product={selectedProduct || undefined}
                onSubmit={handleFormSubmit}
                onCancel={handleFormCancel}
              />
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
             <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
             <p className="ml-2 text-muted-foreground">Loading products...</p>
          </div>
        ) : error ? ( // Display error if loading failed
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-center">
               <p>{error}</p>
               <Button onClick={fetchProducts} variant="outline" size="sm" className="mt-2">Retry</Button>
            </div>
        ) : products.length === 0 ? ( // Handle no products found
             <div className="text-center py-10 border rounded-md bg-gray-50">
                <p className="text-tulip-charcoal/70">No products found.</p>
                <Button onClick={handleAddProduct} className="mt-4" size="sm">Add your first product</Button>
            </div>
        ) : (
          // --- Product Grid ---
          // Added responsive columns and gap
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4 md:gap-6">
            {products.map((product) => (
              // Product Card structure
              <div key={product.id ?? Math.random()} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100 flex flex-col justify-between overflow-hidden">
                {/* Image Area */}
                 {/* Use aspect-square for consistent card shapes */}
                <div className="h-100 w-full relative overflow-hidden bg-gray-100">
                  <img
                    src={product.images && product.images.length > 0 ? product.images[0] : '/placeholder-image.png'}
                    alt={product.name}
                    className="w-full h-full object-cover" // Fill the square space
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-image.png'; }}
                  />
                </div>
                {/* Details Area */}
                <div className="p-3 flex-grow flex flex-col"> {/* Use flex col here */}
                    <h3 className="font-semibold mb-1 text-sm md:text-base line-clamp-2 flex-grow" title={product.name}>{product.name}</h3> {/* Allow title to grow */}
                    <p className="text-tulip-charcoal/90 text-base md:text-lg font-medium my-1">{product.price?.toFixed(2)} DA</p> {/* Added margin */}
                    {/* Sizes */}
                    {product.availableSizes && product.availableSizes.length > 0 && (
                        <div className="flex flex-wrap gap-1 my-1.5"> {/* Added margin */}
                        {product.availableSizes.map((size) => ( <span key={size} className="px-1.5 py-0.5 text-[10px] md:text-xs text-gray-600 bg-gray-100 rounded-full">{size}</span> ))}
                        </div>
                    )}
                    {/* Colors */}
                    {product.colors && product.colors.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-2"> {/* Adjusted margin */}
                        {product.colors.map((colorName) => { const colorValue = getColorValue(colorName); if (!colorValue) return null; return ( <span key={colorName} title={colorName} className="block w-3 h-3 rounded-full border border-gray-300 shadow-xs" style={{ backgroundColor: colorValue }}></span> ); })}
                        </div>
                    )}
                     {/* Actions Area - Pushed to bottom */}
                     <div className="flex justify-end gap-2 border-t border-gray-100 pt-2 mt-auto"> {/* Use mt-auto */}
                        <Button variant="outline" size="sm" className="text-xs px-2 py-1 h-auto" onClick={() => handleEditProduct(product)}> Edit </Button>
                        <Button variant="destructive" size="sm" className="text-xs px-2 py-1 h-auto" onClick={() => handleDeleteClick(product)}> Delete </Button>
                    </div>
                </div>

              </div>
            ))}
          </div>
          // --- End Product Grid ---
        )}

        {/* Error Display (for delete errors, etc.) */}
        {error && !loading && products.length > 0 && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {/* Confirmation Dialog (Unchanged) */}
        <ConfirmationDialog
          isOpen={isDeleteDialogOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title="Confirm Deletion"
          message={`Are you sure you want to delete the product "${productToDelete?.name}"? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
        />
      </div>
    </AdminLayout>
  );
};

export default AdminProducts;