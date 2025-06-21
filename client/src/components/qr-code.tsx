import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

interface QRCodeProps {
  value: string;
  size?: number;
  className?: string;
}

export default function QRCodeComponent({ value, size = 200, className = "" }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (canvasRef.current && value) {
      setIsLoading(true);
      setError(null);
      
      QRCode.toCanvas(canvasRef.current, value, {
        width: size,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M'
      }).then(() => {
        setIsLoading(false);
      }).catch((err: Error) => {
        console.error('Error generating QR code:', err);
        setError('Kunde inte generera QR-kod');
        setIsLoading(false);
      });
    }
  }, [value, size]);

  if (error) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300`} 
           style={{ width: size, height: size }}>
        <p className="text-sm text-gray-500 text-center">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded"
             style={{ width: size, height: size }}>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
        </div>
      )}
      <canvas ref={canvasRef} className={className} style={{ display: isLoading ? 'none' : 'block' }} />
    </div>
  );
}