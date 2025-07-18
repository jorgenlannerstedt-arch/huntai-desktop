import React, { useState, useEffect } from 'react';
import { MapPin, Clock, User, Phone, QrCode, Send, Check, X, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { HuntVerificationService } from '@/services/hunt-verification';
import HuntVerificationDialog from './hunt-verification-dialog';
import QRCodeScanner from './qr-code-scanner';

interface HuntVerificationProps {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export default function HuntVerification({ user }: HuntVerificationProps) {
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
          toast({
            title: "Platsåtkomst nekad",
            description: "Vi behöver din plats för att verifiera jaktåtkomst",
            variant: "destructive",
          });
        }
      );
    }
  }, []);

  const handleVerifyHuntAccess = async () => {
    if (!currentLocation) {
      toast({
        title: "Ingen plats tillgänglig",
        description: "Vi behöver din plats för att verifiera jaktåtkomst",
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
      } else {
        setShowDialog(true);
      }
    } catch (error) {
      console.error('Hunt verification error:', error);
      toast({
        title: "Verifieringsfel",
        description: "Kunde inte verifiera jaktåtkomst. Kontrollera internetanslutningen.",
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
      const response = await HuntVerificationService.sendManualAccessRequest({
        huntId: verificationResult.huntId,
        userEmail: verificationResult.userEmail,
        userName: userName,
        message: `Jägare ${userName} behöver tillgång till jakten. E-post eller telefonnummer matchar inte inbjudan.`,
        userLocation: currentLocation
      });

      if (response.success) {
        toast({
          title: "Förfrågan skickad",
          description: `Jaktledaren ${response.details?.huntLeader || ''} har fått din förfrågan`,
          variant: "default",
        });
      } else {
        toast({
          title: "Kunde inte skicka förfrågan",
          description: "Försök igen eller använd QR-kod alternativet",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error sending request:', error);
      toast({
        title: "Fel vid förfrågan",
        description: "Kontrollera internetanslutningen och försök igen",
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
      const response = await HuntVerificationService.requestQRAccess({
        huntId: verificationResult.huntId,
        userEmail: verificationResult.userEmail,
        userName: userName,
        qrCode: qrCode
      });

      if (response) {
        toast({
          title: "QR-kod accepterad",
          description: "Åtkomst beviljad via QR-kod",
          variant: "default",
        });

        setVerificationResult({
          ...verificationResult,
          isAuthorized: true
        });
      } else {
        toast({
          title: "Ogiltig QR-kod",
          description: "QR-koden kunde inte verifieras",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('QR scan error:', error);
      toast({
        title: "QR-kod fel",
        description: "Kunde inte behandla QR-koden",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQRScanError = (error: string) => {
    console.error('QR scan error:', error);
    toast({
      title: "Kamerafel",
      description: error,
      variant: "destructive",
    });
  };

  const handleQRScanClose = () => {
    setShowQRScanner(false);
    setShowDialog(true);
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      {/* Location Status */}
      <div className="mb-6 p-4 bg-white rounded-lg shadow-sm">
        <div className="flex items-center space-x-3">
          <MapPin className={`w-5 h-5 ${currentLocation ? 'text-green-500' : 'text-gray-400'}`} />
          <div>
            <h3 className="font-medium text-gray-900">Plats</h3>
            <p className="text-sm text-gray-500">
              {currentLocation 
                ? `${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}`
                : 'Hämtar position...'
              }
            </p>
          </div>
        </div>
      </div>

      {/* User Information */}
      <div className="mb-6 p-4 bg-white rounded-lg shadow-sm">
        <div className="flex items-center space-x-3">
          <User className="w-5 h-5 text-blue-500" />
          <div>
            <h3 className="font-medium text-gray-900">{userName}</h3>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>
        </div>
      </div>

      {/* Hunt Verification Status */}
      {verificationResult && (
        <div className="mb-6 p-4 bg-white rounded-lg shadow-sm">
          <div className="flex items-center space-x-3">
            {verificationResult.isAuthorized ? (
              <Check className="w-5 h-5 text-green-500" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-orange-500" />
            )}
            <div>
              <h3 className="font-medium text-gray-900">{verificationResult.huntTitle}</h3>
              <p className="text-sm text-gray-500">
                {verificationResult.isAuthorized 
                  ? 'Åtkomst beviljad'
                  : 'Inbjudan saknas'
                }
              </p>
            </div>
          </div>
        </div>
      )}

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

      {/* Hunt Verification Dialog */}
      {showDialog && verificationResult && (
        <HuntVerificationDialog
          isOpen={showDialog}
          onClose={() => setShowDialog(false)}
          huntTitle={verificationResult.huntTitle}
          huntDate={verificationResult.huntDate}
          userEmail={verificationResult.userEmail}
          mismatchReason={verificationResult.mismatchReason}
          onQRScan={handleQRScan}
          onSendRequest={handleSendRequest}
          isLoading={isLoading}
        />
      )}

      {/* QR Scanner */}
      {showQRScanner && (
        <QRCodeScanner
          onScanSuccess={handleQRScanSuccess}
          onScanError={handleQRScanError}
          onClose={handleQRScanClose}
        />
      )}
    </div>
  );
}