import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import HuntForm from "@/components/hunt-form";
import BackButton from "@/components/back-button";
import forestBackground from "@assets/forest_1749141956319.jpg";

export default function AddHunt() {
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

  if (isLoading || !isAuthenticated) {
    return null;
  }

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${forestBackground})`,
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
            <h1 className="text-3xl font-bold text-charcoal mb-2">Lägg till nytt Vilt</h1>
            <p className="text-gray-600">Registrera din senaste jaktprestation</p>
          </div>
          
          <div className="max-w-4xl">
            <HuntForm />
          </div>
        </main>
      </div>
    </div>
  );
}
