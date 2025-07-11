import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import DualLogoUpload from "@/components/dual-logo-upload";
import MobileLogoUpload from "@/components/mobile-logo-upload";
import BackgroundImageUpload from "@/components/background-image-upload";
import LandingBackgroundUpload from "@/components/landing-background-upload";
import HuntListBackgroundUpload from "@/components/hunt-list-background-upload";
import PropertyBackgroundUpload from "@/components/property-background-upload";
import SimpleTrophyUpload from "@/components/simple-trophy-upload";

import TrophyCardsDisplay from "@/components/trophy-cards-display";
import BackButton from "@/components/back-button";
import GeneralBackgroundUpload from "@/components/general-background-upload";
import FriendsBackgroundUpload from "@/components/friends-background-upload";
import HuntInvitationsBackgroundUpload from "@/components/hunt-invitations-background-upload";


export default function Admin() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Obehörig",
        description: "Du är utloggad. Loggar in igen...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-sage flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-forest border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Laddar...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundColor: '#f8fafc',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <BackButton text="Tillbaka" onClick={() => window.location.href = "/"} className="text-orange-600 hover:text-orange-700 flex items-center mb-4" />
          <h1 className="text-3xl font-bold text-charcoal mb-2">Administration</h1>
          <p className="text-gray-600">Hantera appinställningar och konfiguration</p>
        </div>

        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold text-charcoal mb-4">Logotyper</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <DualLogoUpload />
              </div>
              <div>
                <MobileLogoUpload />
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Allmän Bakgrundsbild</h2>
              <GeneralBackgroundUpload />
            </div>
            
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Jaktvänner Bakgrundsbild</h2>
              <FriendsBackgroundUpload />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Jaktinbjudningar Bakgrundsbild</h2>
              <HuntInvitationsBackgroundUpload />
            </div>
            
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Jaktlista Bakgrundsbild</h2>
              <HuntListBackgroundUpload />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Jaktminnen Bakgrundsbild</h2>
              <BackgroundImageUpload />
            </div>
            
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Loginssida Bakgrundsbild</h2>
              <LandingBackgroundUpload />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Jaktmarks Bakgrundsbild</h2>
              <PropertyBackgroundUpload />
            </div>
            
            <div>
              {/* Empty space for visual balance */}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Information</h2>
              <div className="bg-white p-6 rounded-xl shadow-lg">
                <p className="text-sm text-gray-600 mb-4">
                  Här kan du hantera globala inställningar för Huntbase-appen.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Version:</span>
                    <span className="font-medium">1.0.0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Miljö:</span>
                    <span className="font-medium">Utveckling</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-charcoal mb-4">Anpassade Trofékort</h2>
            <div className="space-y-4">
              <SimpleTrophyUpload />
              <TrophyCardsDisplay />
            </div>
          </div>
        </div>
        </main>
      </div>
    </div>
  );
}