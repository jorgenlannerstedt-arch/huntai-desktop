import React, { useState, useEffect } from 'react';
import { MapPin, Clock, User, Phone, QrCode, Send, Check, X, AlertTriangle, Eye, ChevronLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { HuntVerificationService } from '@/services/hunt-verification';
import { useQuery } from '@tanstack/react-query';
import HuntVerificationDialog from './hunt-verification-dialog';
import QRCodeScanner from './qr-code-scanner';
import verifyBgPath from '@assets/Figma/verify.jpg';
import HuntcenterLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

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

  // Check for upcoming hunts
  const { data: upcomingHunts, isLoading: huntLoading } = useQuery({
    queryKey: ['/api/user-upcoming-hunts'],
    retry: false,
  });

  const hasUpcomingHunts = (upcomingHunts as any)?.hasUpcomingHunts || false;
  const todaysHunts = (upcomingHunts as any)?.todaysHunts || [];

  useEffect(() => {
    // Get current location with cross-platform support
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
          let errorMessage = "Vi behöver din plats för att verifiera jaktåtkomst";
          
          // Cross-platform error handling
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = "Platsåtkomst nekad. Aktivera platsåtkomst i webbläsarinställningar.";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = "Platsdata inte tillgänglig. Kontrollera GPS-inställningar.";
              break;
            case error.TIMEOUT:
              errorMessage = "Timeout vid platsförfrågan. Försök igen.";
              break;
          }
          
          toast({
            title: "Platsåtkomst nekad",
            description: errorMessage,
            variant: "destructive",
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 20000, // 20 second timeout for both platforms
          maximumAge: 300000 // 5 minute cache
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

  const handleBrowseApp = () => {
    // Navigate to browse mode (implement based on your app structure)
    toast({
      title: "Upptäck funktioner",
      description: "Utforska appen och dess funktioner",
      variant: "default",
    });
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
        userLocation: currentLocation || undefined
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
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={verifyBgPath} 
          alt="Huntcenter Hunt Verification Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      
      {/* Content overlay */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Back button */}
        <div className="absolute top-4 left-4 z-20">
          <button
            onClick={() => window.history.back()}
            className="p-2 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
            style={{ marginTop: '16px' }}
          >
            <ChevronLeft className="w-6 h-6 text-gray-700" />
          </button>
        </div>
        
        {/* Logo */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntcenterLogoVertical} 
            alt="Huntcenter Logo"
            className="w-32 h-auto"
          />
        </div>
        
        {/* Main content */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          {/* Welcome Message */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-black mb-2">
              Välkommen, {user.firstName}!
            </h1>
            <p className="text-black">
              {huntLoading ? 'Kontrollerar jaktinbjudningar...' : 
               hasUpcomingHunts ? `Du har ${todaysHunts.length > 0 ? todaysHunts.length + ' jakt' + (todaysHunts.length > 1 ? 'er' : '') + ' idag' : 'kommande jakter'}` : 
               'Inga planerade jakter'}
            </p>
          </div>

        {/* Location Status */}
        <div className="mb-4 p-4 bg-white bg-opacity-90 rounded-lg shadow-sm w-full max-w-sm">
          <div className="flex items-center space-x-3">
            <MapPin className={`w-5 h-5 ${currentLocation ? 'text-green-500' : 'text-gray-400'}`} />
            <div>
              <h3 className="font-medium text-gray-900">Din plats</h3>
              <p className="text-sm text-gray-600">
                {currentLocation 
                  ? 'Plats bekräftad'
                  : 'Hämtar position...'
                }
              </p>
            </div>
          </div>
        </div>

        {/* Hunt Status */}
        {verificationResult && (
          <div className="mb-4 p-4 bg-white bg-opacity-90 rounded-lg shadow-sm w-full max-w-sm">
            <div className="flex items-center space-x-3">
              {verificationResult.isAuthorized ? (
                <Check className="w-5 h-5 text-green-500" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-orange-500" />
              )}
              <div>
                <h3 className="font-medium text-gray-900">{verificationResult.huntTitle}</h3>
                <p className="text-sm text-gray-600">
                  {verificationResult.isAuthorized 
                    ? 'Åtkomst beviljad'
                    : 'Inbjudan saknas'
                  }
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="w-full max-w-sm space-y-4">
          {/* Primary Action - Conditional based on hunt status */}
          {hasUpcomingHunts ? (
            <button
              onClick={handleVerifyHuntAccess}
              disabled={isLoading || !currentLocation}
              className="w-full bg-black text-white py-4 px-6 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-xl drop-shadow-lg"
              style={{ 
                fontFamily: 'Rockwell, serif',
                paddingTop: '20px',
                paddingBottom: '16px'
              }}
            >
              {isLoading ? 'Ansluter...' : 'Anslut till dagens jakt'}
            </button>
          ) : (
            <button
              onClick={handleVerifyHuntAccess}
              disabled={isLoading || !currentLocation}
              className="w-full bg-black text-white py-4 px-6 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-xl drop-shadow-lg"
              style={{ 
                fontFamily: 'Rockwell, serif',
                paddingTop: '20px',
                paddingBottom: '16px'
              }}
            >
              {isLoading ? 'Verifierar...' : 'Verifiera jaktåtkomst'}
            </button>
          )}

          {/* Secondary Action - Browse App */}
          <button
            onClick={handleBrowseApp}
            className="w-full bg-white bg-opacity-90 text-gray-800 py-4 px-6 rounded-lg hover:bg-opacity-100 transition-colors shadow-lg drop-shadow-md"
            style={{ 
              fontFamily: 'Rockwell, serif',
              paddingTop: '20px',
              paddingBottom: '16px'
            }}
          >
            <Eye className="w-5 h-5 inline mr-2" />
            Utforska appen
          </button>
        </div>

          {/* Hunt Information for Today's Hunts */}
          {todaysHunts.length > 0 && (
            <div className="mt-8 p-4 bg-white bg-opacity-90 rounded-lg shadow-sm w-full max-w-sm">
              <h3 className="font-medium text-gray-900 mb-2">Dagens jakter</h3>
              {todaysHunts.map((hunt: any, index: number) => (
                <div key={index} className="flex items-center space-x-2 text-sm text-gray-600 mb-1">
                  <Clock className="w-4 h-4" />
                  <span>{hunt.title || 'Jakt'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hunt Verification Dialog */}
      {showDialog && verificationResult && (
        <HuntVerificationDialog
          isOpen={showDialog}
          onClose={() => setShowDialog(false)}
          huntTitle={verificationResult.huntTitle}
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
          isOpen={showQRScanner}
          onScanSuccess={handleQRScanSuccess}
          onScanError={handleQRScanError}
          onClose={handleQRScanClose}
        />
      )}
    </div>
  );
}