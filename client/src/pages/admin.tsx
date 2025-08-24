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
import WildlifeImageUpload from "@/components/wildlife-image-upload";

import TrophyCardsDisplay from "@/components/trophy-cards-display";
import BackButton from "@/components/back-button";
import GeneralBackgroundUpload from "@/components/general-background-upload";
import FriendsBackgroundUpload from "@/components/friends-background-upload";
import HuntInvitationsBackgroundUpload from "@/components/hunt-invitations-background-upload";
import ContentBackgroundUpload from "@/components/content-background-upload";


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

        <div className="space-y-12">
          {/* Logo Management Section */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Logotyper</h2>
              <p className="text-sm text-gray-600">Hantera logotyper för olika delar av applikationen</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <DualLogoUpload />
                <MobileLogoUpload />
              </div>
            </div>
          </section>

          {/* Background Images Section */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Bakgrundsbilder</h2>
              <p className="text-sm text-gray-600">Anpassa bakgrundsbilder för olika sidor</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Allmän Bakgrund</h3>
                  <GeneralBackgroundUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Jaktvänner</h3>
                  <FriendsBackgroundUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Jaktinbjudningar</h3>
                  <HuntInvitationsBackgroundUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Jaktlista</h3>
                  <HuntListBackgroundUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Jaktminnen</h3>
                  <BackgroundImageUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Loginssida</h3>
                  <LandingBackgroundUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Jaktmarks</h3>
                  <PropertyBackgroundUpload />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Innehållsbakgrund</h3>
                  <ContentBackgroundUpload />
                </div>
              </div>
            </div>
          </section>

          {/* System Information Section */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Systeminformation</h2>
              <p className="text-sm text-gray-600">Allmän information om systemet</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-sm text-gray-600">Version</span>
                    <span className="text-sm font-medium">1.0.0</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-sm text-gray-600">Miljö</span>
                    <span className="text-sm font-medium">Utveckling</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-sm text-gray-600">Status</span>
                    <span className="text-sm font-medium text-green-600">Aktiv</span>
                  </div>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-700">
                    Här kan du hantera globala inställningar för Huntbase-appen, inklusive logotyper, bakgrundsbilder och anpassade trofékort.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Wildlife Images Section */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Viltbilder för Demo</h2>
              <p className="text-sm text-gray-600">Ladda upp verkliga bilder av nordisk vilt för presentation och demonstration</p>
            </div>
            <div className="p-6">
              <WildlifeImageUpload />
            </div>
          </section>

          {/* Trophy Cards Section */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Anpassade Trofékort</h2>
              <p className="text-sm text-gray-600">Hantera anpassade trofékort för olika djurarter</p>
            </div>
            <div className="p-6 space-y-6">
              <SimpleTrophyUpload />
              <TrophyCardsDisplay />
            </div>
          </section>
        </div>
        </main>
      </div>
    </div>
  );
}