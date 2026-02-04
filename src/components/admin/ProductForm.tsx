import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Product } from '../customer/ProductCard';
import { db } from '@/lib/firebase';
import { collection, addDoc, doc, updateDoc,serverTimestamp } from 'firebase/firestore';
import { X, Loader2 } from 'lucide-react';
import imageCompression from 'browser-image-compression';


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

// Extend the Product type to include additional fields needed for the form
interface ProductFormData extends Product {
  description?: string;
  stock?: number;
}

export interface ProductSubmitData {
  id?: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  description?: string;
  images?: string[]; // Array of base64 strings or URLs
  availableSizes?: string[];
  colors?: string[];
  createdAt?: any; // Allow Date, Timestamp or string
  updatedAt?: any;
}

interface ProductFormProps {
  product?: ProductSubmitData;
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

type ProductFormValues = {
  name: string;
  price: number;
  stock: number;
  category: string;
  description: string;
  images: File[]; 
  availableSizes: string[];
  colors: string[];

};

const ProductForm: React.FC<ProductFormProps> = ({ product, onSubmit, onCancel }) => {
  const { register, handleSubmit, formState: { errors }, setValue, getValues, watch } = useForm<ProductFormValues>({
    defaultValues: {
      name: product?.name || '',
      price: product?.price || 0,
      stock: product?.stock || 0,
      category: product?.category || '',
      description: product?.description || '',
      images: [],
      availableSizes: product?.availableSizes || [],
      colors: product?.colors || []
    }
  });

  const [selectedSizes, setSelectedSizes] = useState<string[]>(product?.availableSizes || []);
  const [selectedColors, setSelectedColors] = useState<string[]>(product?.colors || []);
  const [imagePreviews, setImagePreviews] = useState<string[]>(product?.images || []);
  // State for tracking which files are currently being processed
  const [processingFiles, setProcessingFiles] = useState<string[]>([]); // Store filenames
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);



  const handleSizeClick = (size: string) => {
    setSelectedSizes(prev => {
      const newSizes = prev.includes(size)
        ? prev.filter(s => s !== size)
        : [...prev, size];
      setValue('availableSizes', newSizes);
      return newSizes;
    }); 
  };
  const handleColorClick = (color: string) => {
    setSelectedColors(prev => {
      const newColors = prev.includes(color)
        ? prev.filter(s => s !== color)
        : [...prev, color];
      setValue('colors', newColors);
      return newColors;
    });
  };

  const compressImage = async (file: File, onProgress: (progress: number) => void) => {
    // Increase compression rate => Make files smaller
    const options = {
      maxSizeMB: 0.15, // DECREASED from 0.5 for more compression
      maxWidthOrHeight: 800, // DECREASED from 1024
      useWebWorker: true,
      // Let the handler manage progress state based on multiple files
      onProgress: onProgress,
       // initialQuality: 0.7 // Can lower this too for more compression (default 0.8)
    };
    try {
      const compressedFile = await imageCompression(file, options);
      return compressedFile;
    } catch (error) {
      console.error(`Error compressing image ${file.name}:`, error);
      throw error; // Re-throw to handle it in the caller
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      return; // No files selected
    }

    setUploadError(null); // Reset previous errors
    const currentFiles = getValues('images') || []; // Get files already in the form state
    const currentPreviews = [...imagePreviews]; // Copy existing previews
    const newFilesToProcess = Array.from(files);
    const processedNewFiles: File[] = [];
    const newPreviews: string[] = [];
    const processingTracker: string[] = newFilesToProcess.map(f => f.name);

    setProcessingFiles(processingTracker); // Indicate which files are starting

    try {
        // Process each new file sequentially for clearer progress/error handling
        for (const file of newFilesToProcess) {
             let compressedFile = file; // Default to original file
             try {
                 // Update progress for this specific file (implementation detail - maybe show overall?)
                 // For simplicity, we won't show per-file progress here, just overall status
                 compressedFile = await compressImage(file, (progress) => {
                      // Can update a more complex progress state here if needed
                 });
             } catch (compressionError) {
                 console.warn(`Could not compress ${file.name}, using original.`);
                 // Optionally notify user compression failed for this file
             }

             processedNewFiles.push(compressedFile);

             // Generate preview
             const reader = new FileReader();
             const previewPromise = new Promise<string>((resolve, reject) => {
                 reader.onloadend = () => resolve(reader.result as string);
                 reader.onerror = reject;
                 reader.readAsDataURL(compressedFile); // Read the (potentially compressed) file
             });

             try {
                const previewDataUrl = await previewPromise;
                newPreviews.push(previewDataUrl);
             } catch (readError) {
                 console.error(`Error reading file ${file.name} for preview:`, readError);
                 // Skip preview for this file, maybe notify user
             }

             // Update processing tracker (remove file when done)
             setProcessingFiles(prev => prev.filter(name => name !== file.name));
        }

        // Update form state and previews *after* all files are processed
        setValue('images', [...currentFiles, ...processedNewFiles], { shouldValidate: true, shouldDirty: true });
        setImagePreviews([...currentPreviews, ...newPreviews]);

    } catch (error: any) { // Catch any unexpected error during the loop
        console.error('Error processing images:', error);
        setUploadError(`An error occurred during image processing: ${error.message}`);
        setProcessingFiles([]); // Clear processing state on error
    } finally {
        // Clear processing state even if successful (already done individually, but as fallback)
        setProcessingFiles([]);
        // Reset the file input visually so the same file(s) can be selected again if needed
         if (e.target) {
             e.target.value = '';
         }
    }
  };
  const handleRemoveImage = (indexToRemove: number) => {
    // Remove from form state (File array)
    const currentFiles = getValues('images');
    const updatedFiles = currentFiles.filter((_, index) => index !== indexToRemove);
    setValue('images', updatedFiles, { shouldDirty: true });

    // Remove from preview state (string array)
    const updatedPreviews = imagePreviews.filter((_, index) => index !== indexToRemove);
    setImagePreviews(updatedPreviews);
};

const onSubmitForm = async (data: ProductFormValues) => {
  // Check if processing is still happening (shouldn't be, but safety check)
  if (processingFiles.length > 0) {
      alert("Please wait for images to finish processing.");
      return;
  }

  setIsSubmitting(true); // Use separate state for form submission vs file processing
  setError(null); // Reset previous submission errors

  try {
    // --- Process Images ---
    // Get existing images (if editing) and newly added files
    const existingImageUrls = product?.images?.filter(url => imagePreviews.includes(url)) || []; // Keep URLs that weren't removed
    const newFiles = data.images; // Files added in this session
    const newImageBase64Strings: string[] = [];


    // Convert new files to Base64
    // Use Promise.all to handle multiple async operations
    await Promise.all(newFiles.map(file =>
        new Promise<void>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                newImageBase64Strings.push(reader.result as string);
                resolve();
            };
            reader.onerror = reject; // Handle read errors
            reader.readAsDataURL(file);
        })
    ));

    // Combine existing and new images
    const allImages = [...existingImageUrls, ...newImageBase64Strings];
    // --- End Process Images ---

    // --- Prepare Product Data ---
    const productData: ProductSubmitData = {
      // Keep existing ID if updating
      ...(product?.id && { id: product.id }),
      name: data.name,
      price: Number(data.price),
      stock: Number(data.stock),
      category: data.category,
      description: data.description,
      images: allImages, // Assign the combined array of strings
      availableSizes: selectedSizes, // Use state value synced from clicks
      colors: selectedColors,        // Use state value synced from clicks
      // Use serverTimestamp for creation/update for consistency
      updatedAt: serverTimestamp(),
      // Add createdAt only if it's a new product
      ...( !product?.id && { createdAt: serverTimestamp() } )
    };
    // --- End Prepare Product Data ---


    if (product && product.id) {
      // Update existing product
      const productRef = doc(db, 'products', product.id);
      await updateDoc(productRef, { ...productData }); // Flatten the object to match Firestore's expected structure
      onSubmit({ ...productData, id: product.id }); // Pass back data including ID
    } else {
      // Add new product
      const productsRef = collection(db, 'products');
      const docRef = await addDoc(productsRef, productData);
      onSubmit({ ...productData, id: docRef.id }); // Pass back data with new ID
    }

  } catch (error: any) {
    console.error('Error submitting product:', error);
    setError(`Error submitting product: ${error.message}`); // Set submission error state
  } finally {
    setIsSubmitting(false); // Form submission complete
  }
};
  return (
    <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-6 overflow-y-auto">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input
          {...register("name", { required: true })}
          className="input-field"
          placeholder="Nom de l'article"
        />
        {errors.name && <p className="text-red-500 text-sm mt-1">The name is required</p>}
      </div>

      <div>
        <Label htmlFor="price">Prix</Label>
        <Input
          {...register("price", { required: true, min: 0 })}
          type="number"
          step="0.01"
          className="input-field"
          placeholder="Prix"
        />
        {errors.price && <p className="text-red-500 text-sm mt-1">The price is required</p>}
      </div>
      <div>
        <Label htmlFor="stock">Stock</Label>
        <Input
          {...register("stock", { required: true, min: 0 })}
          type="number"
          step="0.01"
          className="input-field"
          placeholder="Prix"
        />
        {errors.price && <p className="text-red-500 text-sm mt-1">Stock is required</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <Select
          onValueChange={(value) => setValue('category', value)}
          defaultValue={product?.category}
        >
          <SelectTrigger>
            <SelectValue placeholder="Sélectionnez une catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Dresses">Dresses</SelectItem>
            <SelectItem value="Tops">Tops</SelectItem>
            <SelectItem value="Sets">Sets</SelectItem>
            <SelectItem value="Skirts">Skirts</SelectItem>
            <SelectItem value="Abayas">Abayas</SelectItem>
            <SelectItem value="Accessoires">Accessoires</SelectItem>
          </SelectContent>
        </Select>
        {errors.category && (
          <p className="text-sm text-red-500">{errors.category.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          {...register("description")}
          className="input-field"
          placeholder="Description de l'article"
        />
      </div>

      <div>
        <Label>Available sizes</Label>
        <div className="flex flex-wrap gap-2 mt-2">
          {['S-36', 'M-38', 'L-40', 'XL-42', '2XL-44', '3XL-48'].map((size) => (
            <Button
              key={size}
              type="button"
              variant={selectedSizes.includes(size) ? "default" : "outline"}
              className={`${
                selectedSizes.includes(size)
                  ? 'bg-tulip-charcoal text-white'
                  : 'border-tulip-charcoal hover:bg-tulip-charcoal/20'
              }`}
              onClick={() => handleSizeClick(size)}
            >
              {size}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <Label>Available colors</Label>
        <div className="flex flex-wrap gap-3 mt-2 items-center">
          {availableColorOptions.map((colorOption) => (
            <Button // Using button for better accessibility and click handling
              key={colorOption.name} // Use unique key, color name is suitable here
              type="button" // Prevent form submission
              onClick={() => handleColorClick(colorOption.name)} // Pass the color *name*
              className={`w-8 h-8 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all duration-150 ease-in-out ${
                 // Check if the *current color name* is in the selectedColors *array*
                selectedColors.includes(colorOption.name)
                  ? `ring-2 ring-offset-1 ${colorOption.ringColor}` // Apply ring if selected
                  : 'hover:ring-1 hover:ring-gray-400' // Optional hover effect
              }`}
              style={{ backgroundColor: colorOption.value }} // Set background color
              aria-label={`Select ${colorOption.name} color`} // Accessibility
              title={colorOption.name} // Tooltip for color name
            >
              {/* Optional: Add a checkmark for light colors like white if needed for visibility */}
               {selectedColors.includes(colorOption.name) && (colorOption.value === '#FFFFFF' || colorOption.value === '#FFFF00' || colorOption.value === '#FFC0CB') &&
                <span className="text-black text-xs font-bold">✓</span>}
                {selectedColors.includes(colorOption.name) && !(colorOption.value === '#FFFFFF' || colorOption.value === '#FFFF00' || colorOption.value === '#FFC0CB') &&
                <span className="text-white text-xs font-bold">✓</span>}
            </Button>
          ))}
        </div>
         {/* Add validation message if needed */}
         {errors.colors && <p className="text-red-500 text-sm mt-1">{errors.colors.message}</p>}
         {/* Register this field with validation rule if required */}
         {/* <input type="hidden" {...register("colors", { validate: v => v.length > 0 || "Sélectionnez au moins une couleur" })} /> */}
      </div>

      <div>
        <Label htmlFor="image">Image</Label>
        <div className="mt-2">
        <Input
            id="images" // Changed id
            type="file"
            accept="image/*"
            multiple // <-- ADDED THIS ATTRIBUTE
            // We don't register file inputs directly when handling manually
            onChange={handleImageChange}
            className="input-field" // Keep original class
            disabled={processingFiles.length > 0} // Disable while processing any file
          />
          {processingFiles.length > 0 && (
             <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                 <Loader2 className="h-4 w-4 animate-spin" />
                 <span>Processing {processingFiles.length} image(s)... ({processingFiles.join(', ')})</span>
             </div>
          )}

           {/* Upload Error Display */}
           {uploadError && (
                <p className="mt-2 text-sm text-red-600">{uploadError}</p>
           )}

{imagePreviews.length > 0 && (
            // Container for multiple previews (using existing UI patterns)
            <div className="mt-4 flex flex-wrap gap-4">
              {imagePreviews.map((previewSrc, index) => (
                // Container for each preview + remove button
                <div key={index} className="relative">
                  <img
                    src={previewSrc} // Use the data URL or existing URL
                    alt={`Preview ${index + 1}`} // More specific alt text
                    className="w-32 h-32 object-cover rounded-md border" // Keep original classes + add border
                  />
                  {/* Remove Button for this specific image */}
                  <Button
                    type="button"
                    variant="destructive" // Use destructive variant
                    size="icon"
                     // Position top-right relative to the preview container
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                    // Call handler to remove image at this index
                    onClick={() => handleRemoveImage(index)}
                    aria-label={`Remove image ${index + 1}`}
                    disabled={processingFiles.length > 0} // Disable while processing
                  >
                    <X size={14} /> {/* Keep original icon size or adjust */}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="border-tulip-blush text-tulip-charcoal hover:bg-tulip-blush/20"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="bg-tulip-charcoal hover:bg-tulip-charcoal/90"
        >
          {product ? 'Confirm' : 'Add'}
        </Button>
      </div>
    </form>
  );
};



export default ProductForm;


