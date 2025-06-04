import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function AppLogoUpload() {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: appSettings } = useQuery({
    queryKey: ["/api/admin/app-settings"],
  });

  const updateLogoMutation = useMutation({
    mutationFn: async (logoUrl: string) => {
      const response = await apiRequest("POST", "/api/admin/app-logo", { logoUrl });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Applogotyp uppdaterad",
        description: "Den nya logotypen kommer att visas i hela appen",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/app-settings"] });
      // Refresh page to show new logo everywhere
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error) => {
      toast({
        title: "Fel vid uppdatering",
        description: "Kunde inte spara applogotypen. Försök igen.",
        variant: "destructive",
      });
      console.error("Error updating app logo:", error);
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Felaktig filtyp",
        description: "Vänligen välj en bildfil (PNG, JPG, SVG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Filen är för stor",
        description: "Välj en bild som är mindre än 2MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      updateLogoMutation.mutate(result);
      setUploading(false);
    };
    
    reader.onerror = () => {
      setUploading(false);
      toast({
        title: "Fel vid uppladdning",
        description: "Kunde inte läsa filen. Försök igen.",
        variant: "destructive",
      });
    };
    
    reader.readAsDataURL(file);
  };

  const removeAppLogo = () => {
    updateLogoMutation.mutate("");
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Applogotyp (Admin)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
            {appSettings?.logoUrl ? (
              <img 
                src={appSettings.logoUrl} 
                alt="Applogotyp" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-forest flex items-center justify-center text-white font-bold text-lg">
                AH
              </div>
            )}
          </div>
          
          {appSettings?.logoUrl && (
            <Button 
              variant="outline" 
              onClick={removeAppLogo}
              disabled={updateLogoMutation.isPending}
              className="w-full"
            >
              Återställ till standard (AH)
            </Button>
          )}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="app-logo-upload">Ladda upp ny applogotyp</Label>
          <Input
            id="app-logo-upload"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading || updateLogoMutation.isPending}
          />
          <p className="text-xs text-gray-500">
            Stödda format: PNG, JPG, SVG. Max storlek: 2MB. Denna logotyp kommer att visas i hela appen.
          </p>
        </div>
        
        {(uploading || updateLogoMutation.isPending) && (
          <p className="text-sm text-gray-600 text-center">Laddar upp...</p>
        )}
      </CardContent>
    </Card>
  );
}