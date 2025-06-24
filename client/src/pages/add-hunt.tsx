import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";
import HuntForm from "@/components/hunt-form";
import forestBackground from "@assets/bkd_1749123871675.jpg";

export default function AddHunt() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Get custom background for hunt list (same as hunt list page)
  const { data: backgroundData } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-list-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  // Use custom background if available, otherwise fallback to default
  const backgroundImage = backgroundData?.imageUrl || forestBackground;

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
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: window.innerWidth < 768 ? 'contain' : 'cover',
        backgroundPosition: 'right bottom 20px',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <BackButton text="Tillbaka till Jaktminnen" />
            <h1 className="text-3xl font-bold text-charcoal mb-2">Nytt vilt</h1>
            <p className="text-gray-600">Grattis! Registrera din senaste jakt här</p>
          </div>
          
          <HuntForm />
        </main>
      </div>
    </div>
  );
}
