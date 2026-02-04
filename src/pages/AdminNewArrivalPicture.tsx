import React, { useEffect, useState, useRef } from 'react';
import AdminLayout from '@/components/admin/AdminLayout'; // Adjust path
import { Button } from '@/components/ui/button'; // Adjust path
import { Loader2 } from 'lucide-react';
import { db } from '@/lib/firebase'; // Firestore instance
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import imageCompression from 'browser-image-compression'; // Import image compression library

const AdminNewArrivalPicture = () => {
  const [currentPicture, setCurrentPicture] = useState<string>('/placeholder-image.png'); // Placeholder image
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reference to the hidden file input
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Document ID for the sole document in the "new-arrival" collection
  const documentId = 's6xV010Z8pFkuCCXz0bg'; // Replace with the actual document ID

  // Fetch the current picture from Firestore on component mount
  useEffect(() => {
    const fetchCurrentPicture = async () => {
      try {
        const docRef = doc(db, 'new-arrival', documentId);
        const snapshot = await getDoc(docRef);

        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data && data.image) {
            setCurrentPicture(data.image); // Set the current picture
          }
        } else {
          console.error('Document does not exist in the "new-arrival" collection.');
          setError('Failed to fetch the current picture. Document not found.');
        }
      } catch (err) {
        console.error('Error fetching current picture:', err);
        setError('Failed to fetch the current picture.');
      }
    };

    fetchCurrentPicture();
  }, [documentId]);

  // Compress the image before uploading
  const compressImage = async (file: File, onProgress: (progress: number) => void) => {
    const options = {
      maxSizeMB: 0.5, // Compress to a smaller size
      maxWidthOrHeight: 800, // Resize dimensions
      useWebWorker: true,
      onProgress: onProgress,
    };
    try {
      const compressedFile = await imageCompression(file, options);
      return compressedFile;
    } catch (error) {
      console.error(`Error compressing image ${file.name}:`, error);
      throw error;
    }
  };

  const handlePictureChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      // Compress the image
      const compressedFile = await compressImage(file, (progress) => {
        console.log(`Compression progress: ${progress}%`);
      });

      // Convert the compressed image to a base64 string
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Image = reader.result as string;

        // Update the existing document
        const docRef = doc(db, 'new-arrival', documentId);
        await updateDoc(docRef, { image: base64Image });

        setCurrentPicture(base64Image); // Update the displayed picture
        setIsUploading(false);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error('Error uploading picture:', err);
      setError('Failed to upload the picture.');
      setIsUploading(false);
    }
  };

  const handleButtonClick = () => {
    // Trigger the hidden file input when the button is clicked
    fileInputRef.current?.click();
  };

  return (
    <AdminLayout>
      <div className="space-y-6 p-4 md:p-6">
        {/* Header Section */}
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-playfair font-semibold mb-1">New Arrival Picture</h1>
            <p className="text-sm text-muted-foreground">
              Update the picture displayed for new arrivals on your store.
            </p>
          </div>
        </div>

        {/* Current Picture */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-medium mb-4">Current Picture</h3>
          <div className="w-full max-w-md mx-auto">
            <img
              src={currentPicture}
              alt="Current New Arrival"
              className="w-full h-auto rounded-md border border-gray-200"
            />
          </div>
        </div>

        {/* Update Picture */}
        
          <div className="flex flex-col items-center">
            <input
              ref={fileInputRef} // Attach the ref to the hidden input
              type="file"
              accept="image/*"
              id="new-arrival-picture"
              className="hidden"
              onChange={handlePictureChange}
            />
            <Button
              className="bg-tulip-charcoal text-white hover:bg-tulip-charcoal/90"
              disabled={isUploading}
              onClick={handleButtonClick} // Trigger the file input dialog
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Update Picture'
              )}
            </Button>
            {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
          </div>
        </div>
      
    </AdminLayout>
  );
};

export default AdminNewArrivalPicture;