import { useParams } from "wouter";
import MobileWelcome from "@/components/mobile/mobile-welcome";
import MobileDashboard from "@/components/mobile/mobile-dashboard";
import MobileHuntApp from "@/components/mobile/mobile-hunt-app";
import { useQuery } from "@tanstack/react-query";

export default function MobileHunt() {
  const { huntId, page } = useParams<{ huntId: string; page?: string }>();

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const { data: huntEligibility } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/eligibility`],
    enabled: !!huntId && !!user,
  });

  // Show welcome screen if user is not logged in or not eligible
  if (!user || (huntEligibility && !huntEligibility.canJoin)) {
    return <MobileWelcome huntId={huntId} />;
  }

  // Show dashboard if user is eligible and on dashboard page
  if (user && huntEligibility?.canJoin && page === 'dashboard') {
    return (
      <div className="mobile-hunt-container">
        {/* Mobile-optimized meta tags */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="theme-color" content="#16a34a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        
        <MobileDashboard huntId={huntId} userId={user.id} />
      </div>
    );
  }

  // Show hunt app if user is eligible
  if (user && huntEligibility?.canJoin) {
    return (
      <div className="mobile-hunt-container">
        {/* Mobile-optimized meta tags */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="theme-color" content="#16a34a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        
        <MobileHuntApp huntId={huntId} userId={user.id} />
      </div>
    );
  }

  // Loading state
  return <MobileWelcome huntId={huntId} />;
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