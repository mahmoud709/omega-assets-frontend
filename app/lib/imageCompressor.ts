/**
 * Compresses an image file on the client side using HTML5 Canvas
 * and returns it as a base64 string.
 * 
 * Optimized for mobile devices (iOS & Android) to prevent memory allocation failures.
 * 
 * @param file The image File object
 * @param maxWidth Maximum width of the compressed image
 * @param maxHeight Maximum height of the compressed image
 * @param quality JPEG compression quality (0.0 to 1.0)
 */
export function compressImage(
   file: File, 
   maxWidth = 800, 
   maxHeight = 800, 
   quality = 0.7
): Promise<string> {
   return new Promise((resolve, reject) => {
      // Use URL.createObjectURL instead of FileReader to avoid duplicating
      // the raw high-resolution image in memory as a massive Base64 string.
      let objectUrl: string | null = null;
      try {
         objectUrl = URL.createObjectURL(file);
      } catch (err) {
         console.error('Failed to create object URL:', err);
         reject(new Error('Failed to read image file.'));
         return;
      }

      const img = new Image();
      img.src = objectUrl;

      img.onload = () => {
         // Clean up memory reference immediately
         if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
         }

         const canvas = document.createElement('canvas');
         let width = img.width;
         let height = img.height;

         // Calculate new dimensions to keep aspect ratio
         if (width > height) {
            if (width > maxWidth) {
               height = Math.round((height * maxWidth) / width);
               width = maxWidth;
            }
         } else {
            if (height > maxHeight) {
               width = Math.round((width * maxHeight) / height);
               height = maxHeight;
            }
         }

         canvas.width = width;
         canvas.height = height;

         const ctx = canvas.getContext('2d');
         if (!ctx) {
            reject(new Error('Failed to get 2D canvas context.'));
            return;
         }

         try {
            ctx.drawImage(img, 0, 0, width, height);
            
            // Compress to JPEG with specified quality and get base64 string
            const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
            resolve(compressedBase64);
         } catch (err) {
            console.error('Canvas draw or compression error:', err);
            reject(err);
         }
      };

      img.onerror = (err) => {
         console.error('Image object failed to load:', err);
         if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
         }
         reject(new Error('Image failed to load. Please make sure it is a valid image file.'));
      };
   });
}
