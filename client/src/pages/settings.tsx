import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import ProfileImageUpload from "@/components/profile-image-upload";

export default function Settings() {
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
    <div className="min-h-screen bg-sage">
      <Navigation />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-charcoal mb-2">Inställningar</h1>
          <p className="text-gray-600">Anpassa din AfterHunt-upplevelse</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl font-semibold text-charcoal mb-4">Profilbild</h2>
            <ProfileImageUpload />
          </div>
          
          <div>
            <h2 className="text-xl font-semibold text-charcoal mb-4">Information</h2>
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
              <div>
                <h3 className="font-medium text-charcoal">AfterHunt</h3>
                <p className="text-sm text-gray-600">
                  Din digitala jaktdagbok med trofévägg, detaljerad jaktspårning och social delning
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-charcoal text-sm">Funktioner:</h4>
                <ul className="text-sm text-gray-600 space-y-1 mt-1">
                  <li>• Spåra jakter med detaljerad information</li>
                  <li>• Trofévägg med artspecifika statistik</li>
                  <li>• Vänskap och notifikationer</li>
                  <li>• Nordiska jaktbara arter</li>
                  <li>• Egen logotyp</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}