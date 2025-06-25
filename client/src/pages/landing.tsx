import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Logo from "@/components/logo";
import { useQuery } from "@tanstack/react-query";

export default function Landing() {
  const { data: landingBackground, isLoading } = useQuery({
    queryKey: ["/api/landing-background"],
    staleTime: 0, // Always refetch to avoid cache issues
    refetchOnMount: true,
  });
  
  // Improved hunting illustration fallback
  const defaultIllustration = `data:image/svg+xml;base64,${btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
      <defs>
        <linearGradient id="bg1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:#4A90E2;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#7ED321;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="bg2" x1="0%" y1="30%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:#2E7D32;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#1B5E20;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="1920" height="600" fill="url(#bg1)"/>
      <path d="M0,400 Q300,200 600,350 T1200,280 Q1500,180 1920,320 L1920,600 L0,600 Z" fill="#66BB6A" opacity="0.8"/>
      <rect x="0" y="450" width="1920" height="630" fill="url(#bg2)"/>
      <circle cx="400" cy="300" r="80" fill="#4CAF50" opacity="0.6"/>
      <circle cx="800" cy="350" r="60" fill="#4CAF50" opacity="0.4"/>
      <circle cx="1200" cy="280" r="100" fill="#4CAF50" opacity="0.5"/>
      <circle cx="1600" cy="320" r="70" fill="#4CAF50" opacity="0.3"/>
      <text x="960" y="540" text-anchor="middle" fill="white" font-family="Arial" font-size="48" font-weight="bold" opacity="0.8">HUNTBASE</text>
    </svg>
  `)}`;
  
  const backgroundUrl = landingBackground?.imageUrl || defaultIllustration;
  
  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4 relative"
      style={{
        backgroundImage: `url(${backgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        transition: 'background-image 0.3s ease-in-out'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-black/20"></div>
      <Card className="w-full max-w-md relative z-10 backdrop-blur-sm bg-white/80 border border-gray-400/70">
        <CardContent className="pt-10 text-center">
          <div className="flex items-center justify-center mb-8">
            <div className="h-32 w-auto">
              <Logo size="extra-large" type="standing" className="h-32" />
            </div>
          </div>
          
          <p className="text-gray-600 mb-8">
            Huntbase är det optimala jaktverktyget för jägare, jaktlag och markägare. Bjud in jaktkamrater, dokumentera upplevelser och få överblick över din jaktmark med statistik och analyser.
          </p>
          
          <div className="space-y-4">
            <Button 
              className="w-full bg-forest text-white hover:scale-[1.02] transition-transform duration-200"
              onClick={() => window.location.href = '/api/login'}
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
              onClick={() => window.location.href = '/api/login'}
            >
              Skapa konto
            </Button>
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 text-center">
              Copyright Huntbase 2025 – Alla rättigheter förbehålles
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
