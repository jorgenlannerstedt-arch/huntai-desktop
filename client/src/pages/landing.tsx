import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Logo from "@/components/logo";
import { useQuery } from "@tanstack/react-query";
import huntingBackground from "@/assets/hunting-background.jpg";

export default function Landing() {
  const { data: landingBackground } = useQuery({
    queryKey: ["/api/landing-background"],
  });
  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4 relative"
      style={{
        backgroundImage: `url(${landingBackground?.imageUrl || huntingBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-black/20"></div>
      <Card className="w-full max-w-md relative z-10 backdrop-blur-sm bg-white/80 border border-gray-400/70">
        <CardContent className="pt-6 text-center">
          <div className="flex items-center justify-center mb-6">
            <Logo size="extra-large" />
          </div>
          
          <h1 className="text-3xl font-bold text-charcoal mb-2">Huntbook</h1>
          <p className="text-gray-600 mb-8">
            Med Huntbook blir dina jaktupplevelser digitala minnen som du säkert kan dela med andra om du vill. Appen är utvecklad av jägare, för jägare.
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
            
            <p className="text-sm text-gray-500 text-center">
              Börja att bygga dina jaktminnen idag!
            </p>
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 text-center">
              Copyright Huntbook 2025 – Alla rättigheter förbehålles
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
