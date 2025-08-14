import { useParams } from "wouter";
import NavigateToStand from "@/components/mobile/NavigateToStand";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Smartphone } from "lucide-react";

export default function MobileHunt() {
  const { huntId } = useParams<{ huntId: string }>();

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
  });

  const { data: huntEligibility } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/eligibility`],
    enabled: !!huntId && !!user,
  });

  // Loading state
  if (!huntId || !user) {
    return (
      <div className="min-h-screen bg-sage flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Laddar jakt...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not eligible for hunt
  if (huntEligibility && !(huntEligibility as any).canJoin) {
    return (
      <div className="min-h-screen bg-sage flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-orange-500 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Inte berättigad till jakt
            </h2>
            <p className="text-gray-600 mb-4">
              {(huntEligibility as any).reason || "Du har inte tillgång till denna jakt"}
            </p>
            <p className="text-sm text-gray-500">
              Kontakta jaktledaren för mer information
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Mobile hunt interface - use NavigateToStand component (the real mobile interface)
  return (
    <div className="mobile-hunt-container">
      {/* Mobile-optimized meta tags would be added here */}
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      <meta name="theme-color" content="#f97316" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      
      <NavigateToStand />
    </div>
  );
}

// Helper component for desktop users
export function MobileHuntDesktopWarning() {
  return (
    <div className="min-h-screen bg-sage flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 text-center">
          <Smartphone className="h-12 w-12 text-orange-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Mobil jakt-app
          </h2>
          <p className="text-gray-600 mb-4">
            Denna sida är optimerad för mobiltelefoner. Öppna länken på din smartphone för bästa upplevelse.
          </p>
          <p className="text-sm text-gray-500">
            Eller använd din webbläsares utvecklarverktyg för att simulera mobil vy
          </p>
        </CardContent>
      </Card>
    </div>
  );
}