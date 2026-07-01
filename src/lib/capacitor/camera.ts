/**
 * Camera Capture for Vault Document Upload
 * 
 * On native platforms: opens the device camera via @capacitor/camera,
 * returns a File object ready for the /api/upload route.
 * 
 * On web/PWA: falls back to <input type="file" accept="image/*" capture>,
 * which opens the device camera on mobile browsers and file picker on desktop.
 */

import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { isNativePlatform, isPluginAvailable } from './index';

export interface CapturedDocument {
  file: File;
  fileName: string;
  mimeType: string;
}

/**
 * Capture a document photo using the device camera.
 * Returns a File object suitable for uploading to /api/upload.
 * 
 * On native: Uses Capacitor Camera plugin (full camera API).
 * On web: Falls back to a file input with camera capture attribute.
 */
export async function captureDocument(): Promise<CapturedDocument | null> {
  if (isNativePlatform() && isPluginAvailable('Camera')) {
    return captureViaCapacitor();
  }
  return captureViaFileInput();
}

/**
 * Native camera capture using Capacitor Camera plugin.
 */
async function captureViaCapacitor(): Promise<CapturedDocument | null> {
  try {
    const photo = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.Uri,
      source: CameraSource.Camera,
      // Prompt user to choose camera or gallery
      promptLabelHeader: 'Document Capture',
      promptLabelPhoto: 'Choose from Gallery',
      promptLabelPicture: 'Take Photo',
    });

    if (!photo.webPath) return null;

    // Fetch the image from the local URI and convert to a File
    const response = await fetch(photo.webPath);
    const blob = await response.blob();
    
    const mimeType = photo.format === 'png' ? 'image/png' : 'image/jpeg';
    const extension = photo.format === 'png' ? 'png' : 'jpg';
    const fileName = `doc_capture_${Date.now()}.${extension}`;
    
    const file = new File([blob], fileName, { type: mimeType });

    return { file, fileName, mimeType };
  } catch (error) {
    // User cancelled or permission denied
    console.log('Camera capture cancelled or failed:', error);
    return null;
  }
}

/**
 * Web fallback: creates a temporary file input with camera capture attribute.
 * On mobile browsers, this opens the device camera.
 * On desktop browsers, this opens the file picker.
 */
function captureViaFileInput(): Promise<CapturedDocument | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.capture = 'environment'; // Rear camera on mobile
    
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      resolve({
        file,
        fileName: file.name,
        mimeType: file.type,
      });
    };

    // Handle cancel
    input.oncancel = () => resolve(null);
    
    // Trigger the file picker / camera
    input.click();
  });
}
