/**
 * Compresses an image file on the client side using HTML5 Canvas
 * and returns it as a base64 string.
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
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
         const img = new Image();
         img.src = event.target?.result as string;
         img.onload = () => {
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
               reject(new Error('Failed to get 2D context'));
               return;
            }

            ctx.drawImage(img, 0, 0, width, height);

            // Compress to JPEG with specified quality and get base64 string
            const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
            resolve(compressedBase64);
         };
         img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
   });
}
