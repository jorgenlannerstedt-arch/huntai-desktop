import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, Flashlight, FlashlightOff } from 'lucide-react';
import { HuntVerificationService } from '@/services/hunt-verification';
import QrScanner from 'qr-scanner';

interface QRCodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (qrCode: string) => void;
  onScanError: (error: string) => void;
}

export default function QRCodeScanner({
  isOpen,
  onClose,
  onScanSuccess,
  onScanError
}: QRCodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const qrScannerRef = useRef<QrScanner | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      setError(null);
      
      if (!videoRef.current) {
        setError('Video element inte tillgängligt');
        return;
      }

      // Initialize QR Scanner
      qrScannerRef.current = new QrScanner(
        videoRef.current,
        (result) => {
          console.log('QR Code detected:', result.data);
          onScanSuccess(result.data);
        },
        {
          onDecodeError: (err) => {
            // Don't log every frame decode error, it's normal
          },
          preferredCamera: 'environment', // Use back camera
          highlightScanRegion: true,
          highlightCodeOutline: true,
        }
      );

      await qrScannerRef.current.start();
      setIsScanning(true);
      
    } catch (error) {
      console.error('Camera access error:', error);
      setError('Kunde inte komma åt kameran. Kontrollera behörigheter.');
      onScanError('Kamera åtkomst nekades');
    }
  };

  const stopCamera = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop();
      qrScannerRef.current.destroy();
      qrScannerRef.current = null;
    }
    setIsScanning(false);
  };

  const handleVideoClick = () => {
    // QR detection is handled automatically by QrScanner
    // This click handler is kept for accessibility but QR detection happens automatically
    console.log('Video clicked - QR scanner is running automatically');
  };

  const toggleFlash = async () => {
    if (qrScannerRef.current) {
      try {
        if (flashEnabled) {
          await qrScannerRef.current.turnFlashOff();
        } else {
          await qrScannerRef.current.turnFlashOn();
        }
        setFlashEnabled(!flashEnabled);
      } catch (error) {
        console.error('Flash toggle failed:', error);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black text-white">
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-700 rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        <h2 className="text-lg font-semibold">Skanna QR-kod</h2>
        <button
          onClick={toggleFlash}
          className="p-2 hover:bg-gray-700 rounded-full transition-colors"
        >
          {flashEnabled ? (
            <Flashlight className="w-6 h-6 text-yellow-400" />
          ) : (
            <FlashlightOff className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Camera View */}
      <div className="flex-1 relative">
        {error ? (
          <div className="flex items-center justify-center h-full bg-gray-900 text-white">
            <div className="text-center">
              <Camera className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-lg mb-2">Kamera inte tillgänglig</p>
              <p className="text-sm text-gray-400">{error}</p>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              className="w-full h-full object-cover cursor-pointer"
              onClick={handleVideoClick}
              playsInline
              muted
            />
            
            {/* QR Detection Overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative">
                <div className="w-64 h-64 border-4 border-white rounded-lg opacity-50"></div>
                <div className="absolute top-0 left-0 w-8 h-8 border-l-4 border-t-4 border-green-500 rounded-tl-lg"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-r-4 border-t-4 border-green-500 rounded-tr-lg"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-l-4 border-b-4 border-green-500 rounded-bl-lg"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-r-4 border-b-4 border-green-500 rounded-br-lg"></div>
              </div>
            </div>

            {/* Instructions */}
            <div className="absolute bottom-20 left-0 right-0 text-center text-white px-4">
              <p className="text-lg mb-2">Rikta kameran mot QR-koden</p>
              <p className="text-sm text-gray-300">Scanning automatiskt när QR-kod hittas</p>
            </div>
          </>
        )}
      </div>

    </div>
  );
}