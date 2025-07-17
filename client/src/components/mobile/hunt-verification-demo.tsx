import React, { useState, useEffect } from 'react';
import { MapPin, Clock, User, Phone, QrCode, Send, Check, X, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { HuntVerificationService } from '@/services/hunt-verification';
import HuntVerificationDialog from './hunt-verification-dialog';
import QRCodeScanner from './qr-code-scanner';

interface HuntVerificationDemoProps {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export default function HuntVerificationDemo({ user }: HuntVerificationDemoProps) {
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const { toast } = useToast();

  const userName = `${user.firstName} ${user.lastName}`.trim();

  useEffect(() => {
    // Get current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Location error:', error);
          // Use demo coordinates for testing
          setCurrentLocation({
            latitude: 59.3293,
            longitude: 18.0686
          });
        }
      );
    }
  }, []);

  const handleVerifyHuntAccess = async () => {
    if (!currentLocation) {
      toast({
        title: "Platsfel",
        description: "Kunde inte hämta din position",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await HuntVerificationService.verifyHuntAccess(
        currentLocation.latitude,
        currentLocation.longitude,
        user.email,
        userName
      );

      setVerificationResult(result);

      if (result.isAuthorized) {
        toast({
          title: "Åtkomst beviljad",
          description: `Välkommen till ${result.huntTitle}`,
          variant: "default",
        });
      } else if (result.mismatchReason === 'email') {
        setShowDialog(true);
      } else {
        toast({
          title: "Ingen jakt hittades",
          description: "Inga aktiva jakter i närheten",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte verifiera jaktåtkomst",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQRScan = () => {
    setShowDialog(false);
    setShowQRScanner(true);
  };

  const handleSendRequest = async () => {
    if (!verificationResult) return;

    setShowDialog(false);
    setIsLoading(true);

    try {
      await HuntVerificationService.sendManualAccessRequest({
        huntId: verificationResult.huntId,
        userEmail: user.email,
        userName: userName,
        message: `Begär åtkomst till jakt - email mismatch`
      });

      toast({
        title: "Förfrågan skickad",
        description: "Jaktledaren har fått din förfrågan",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte skicka förfrågan",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQRScanSuccess = async (qrCode: string) => {
    if (!verificationResult) return;

    setShowQRScanner(false);
    setIsLoading(true);

    try {
      await HuntVerificationService.requestQRAccess({
        huntId: verificationResult.huntId,
        userEmail: user.email,
        userName: userName,
        qrCode
      });

      toast({
        title: "QR-kod accepterad",
        description: "Åtkomst beviljad via QR-kod",
        variant: "default",
      });

      setVerificationResult({
        ...verificationResult,
        isAuthorized: true
      });
    } catch (error) {
      toast({
        title: "Fel",
        description: "Ogiltig QR-kod",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQRScanError = (error: string) => {
    setShowQRScanner(false);
    toast({
      title: "Kamerafel",
      description: error,
      variant: "destructive",
    });
  };

  return (
    <div className="max-w-md mx-auto p-6 space-y-6">
      {/* User Info Card */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-black">{userName}</h3>
            <p className="text-gray-600">{user.email}</p>
          </div>
        </div>
      </div>

      {/* Location Card */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center space-x-3 mb-4">
          <MapPin className="w-5 h-5 text-blue-600" />
          <h4 className="text-lg font-semibold text-black">Aktuell position</h4>
        </div>
        {currentLocation ? (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              Lat: {currentLocation.latitude.toFixed(6)}
            </p>
            <p className="text-sm text-gray-600">
              Lng: {currentLocation.longitude.toFixed(6)}
            </p>
          </div>
        ) : (
          <p className="text-gray-500">Hämtar position...</p>
        )}
      </div>

      {/* Hunt Verification Button */}
      <button
        onClick={handleVerifyHuntAccess}
        disabled={isLoading || !currentLocation}
        className="w-full bg-green-600 text-white py-4 px-6 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ 
          fontFamily: 'Rockwell, serif',
          paddingTop: '20px',
          paddingBottom: '16px'
        }}
      >
        {isLoading ? 'Verifierar...' : 'Verifiera jaktåtkomst'}
      </button>

      {/* Verification Result */}
      {verificationResult && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center space-x-3 mb-4">
            {verificationResult.isAuthorized ? (
              <Check className="w-6 h-6 text-green-600" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-orange-600" />
            )}
            <h4 className="text-lg font-semibold text-black">
              {verificationResult.isAuthorized ? 'Åtkomst beviljad' : 'Åtkomst nekad'}
            </h4>
          </div>
          
          {verificationResult.huntTitle && (
            <div className="space-y-2">
              <p className="font-medium text-black">{verificationResult.huntTitle}</p>
              <p className="text-sm text-gray-600">
                <Clock className="w-4 h-4 inline mr-1" />
                {verificationResult.huntDate}
              </p>
            </div>
          )}
          
          {verificationResult.mismatchReason === 'email' && (
            <div className="mt-4 p-3 bg-orange-50 rounded-lg">
              <p className="text-sm text-orange-800">
                Din e-post stämmer inte överens med jaktinbjudan. Använd QR-kod eller skicka förfrågan till jaktledaren.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Hunt Verification Dialog */}
      <HuntVerificationDialog
        isOpen={showDialog}
        onClose={() => setShowDialog(false)}
        userEmail={user.email}
        huntTitle={verificationResult?.huntTitle || ''}
        onQRScan={handleQRScan}
        onSendRequest={handleSendRequest}
      />

      {/* QR Code Scanner */}
      <QRCodeScanner
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={handleQRScanSuccess}
        onScanError={handleQRScanError}
      />
    </div>
  );
}