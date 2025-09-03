import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Logo from "@/components/logo";
import { useQuery } from "@tanstack/react-query";

export default function Landing() {
  const { data: landingBackground, isLoading } = useQuery<{imageUrl?: string}>({
    queryKey: ["/api/landing-background"],
    staleTime: 0, // Always refetch to avoid cache issues
    refetchOnMount: true,
  });
  
  const backgroundUrl = landingBackground?.imageUrl;
  
  return (
    <div 
      className="fixed inset-0 w-full h-full flex items-center justify-center px-4 overflow-hidden"
      style={{
        backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : 'none',
        backgroundColor: '#efeddf', // Updated background color
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        transition: 'background-image 0.3s ease-in-out'
      }}
    >

      <Card className="w-full max-w-md relative z-10 backdrop-blur-sm bg-white/80 border border-gray-400/70">
        <CardContent className="pt-10 text-center">
          <div className="flex items-center justify-center mb-8">
            <div className="h-32 w-auto">
              <Logo size="extra-large" type="standing" className="h-32" />
            </div>
          </div>
          
          <p className="text-gray-600 mb-8">
            HuntAi är det optimala jaktverktyget för jägare, jaktledare och markägare. Bjud in jaktkamrater, dokumentera upplevelser och få överblick över din jaktmark med statistik och analyser.
          </p>
          
          <div className="space-y-4">
            <Button 
              className="w-full bg-forest text-white hover:scale-[1.02] transition-transform duration-200"
              onClick={() => {
                // Desktop app uses authentication bypass - go directly to home
                window.location.href = '/';
              }}
            >
              Logga in
            </Button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">eller</span>
              </div>
            </div>
            
            <Button 
              variant="outline"
              className="w-full border-forest text-forest hover:scale-[1.02] transition-transform duration-200"
              onClick={() => {
                // Desktop app uses authentication bypass - go directly to home
                window.location.href = '/';
              }}
            >
              Skapa konto
            </Button>
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 text-center">
              Copyright HuntAi 2025 – Alla rättigheter förbehålles
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
