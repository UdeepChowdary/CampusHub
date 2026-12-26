/**
 * Client-side image compression utility.
 * Resizes and compresses user-uploaded images using HTML5 Canvas so they fit
 * safely within Google Cloud Firestore's 1 MiB (1,048,487 bytes) property limit.
 */

export async function compressImageFile(
  file: File,
  maxDimension: number = 1200,
  initialQuality: number = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    // If not an image, reject
    if (!file.type.startsWith("image/")) {
      reject(new Error("Selected file is not an image."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = (e) => {
      const rawData = e.target?.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error("Failed to load image in browser."));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext("2d");

          if (!ctx) {
            resolve(rawData);
            return;
          }

          // Fill white background in case of transparent PNG converted to JPEG
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          // Convert to JPEG with quality
          let compressed = canvas.toDataURL("image/jpeg", initialQuality);

          // If still over 650KB (approx 665,000 chars), step down quality to ensure safe sub-1MB Firestore storage
          if (compressed.length > 650 * 1024) {
            compressed = canvas.toDataURL("image/jpeg", 0.65);
          }

          if (compressed.length > 750 * 1024) {
            compressed = canvas.toDataURL("image/jpeg", 0.50);
          }

          resolve(compressed);
        } catch {
          resolve(rawData);
        }
      };
      img.src = rawData;
    };
    reader.readAsDataURL(file);
  });
}
