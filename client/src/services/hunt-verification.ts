import { apiRequest } from '@/lib/queryClient';

export interface HuntVerificationResult {
  isAuthorized: boolean;
  huntId?: number;
  huntTitle?: string;
  huntDate?: string;
  userEmail?: string;
  mismatchReason?: 'email' | 'name' | 'not_invited';
}

export interface QRAccessRequest {
  huntId: number;
  userEmail: string;
  userName: string;
  qrCode: string;
}

export interface ManualAccessRequest {
  huntId: number;
  userEmail: string;
  userName: string;
  message?: string;
  userLocation?: {
    latitude: number;
    longitude: number;
  };
}

export class HuntVerificationService {
  /**
   * Verify if user has access to a hunt based on their current location and account info
   */
  static async verifyHuntAccess(
    latitude: number,
    longitude: number,
    userEmail: string,
    userName: string
  ): Promise<HuntVerificationResult> {
    try {
      const response = await apiRequest('/api/hunt/verify-access', {
        method: 'POST',
        body: JSON.stringify({
          latitude,
          longitude,
          userEmail,
          userName
        })
      });

      return response;
    } catch (error) {
      console.error('Hunt verification failed:', error);
      throw new Error('Kunde inte verifiera jaktåtkomst');
    }
  }

  /**
   * Request access to hunt using QR code
   */
  static async requestQRAccess(request: QRAccessRequest): Promise<boolean> {
    try {
      const response = await apiRequest('/api/hunt/request-qr-access', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      return response.success;
    } catch (error) {
      console.error('QR access request failed:', error);
      throw new Error('Kunde inte behandla QR-kod');
    }
  }

  /**
   * Send manual access request to hunt leader
   */
  static async sendManualAccessRequest(request: ManualAccessRequest): Promise<any> {
    try {
      const response = await apiRequest('/api/hunt/request-manual-access', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      return response;
    } catch (error) {
      console.error('Manual access request failed:', error);
      throw new Error('Kunde inte skicka förfrågan');
    }
  }

  /**
   * Generate QR code for hunt access (for authorized users)
   */
  static async generateHuntQRCode(huntId: number): Promise<string> {
    try {
      const response = await apiRequest(`/api/hunt/${huntId}/generate-qr`, {
        method: 'POST'
      });

      return response.qrCode;
    } catch (error) {
      console.error('QR code generation failed:', error);
      throw new Error('Kunde inte generera QR-kod');
    }
  }

  /**
   * Start camera for QR code scanning - cross-platform support
   */
  static async requestCameraAccess(): Promise<MediaStream> {
    try {
      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API inte tillgänglig på denna enhet');
      }

      // Cross-platform camera constraints
      const constraints = {
        video: {
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      return stream;
    } catch (error: any) {
      console.error('Camera access denied:', error);
      
      // Cross-platform error handling
      let errorMessage = 'Kamera åtkomst nekades';
      if (error.name === 'NotAllowedError') {
        errorMessage = 'Kamera åtkomst nekades. Aktivera kameraåtkomst i webbläsarinställningar.';
      } else if (error.name === 'NotFoundError') {
        errorMessage = 'Ingen kamera hittades på enheten.';
      } else if (error.name === 'NotReadableError') {
        errorMessage = 'Kamera används av annan app. Stäng andra appar och försök igen.';
      }
      
      throw new Error(errorMessage);
    }
  }
}