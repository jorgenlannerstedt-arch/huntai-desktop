import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function DualLogoUpload() {
  const [uploadingStanding, setUploadingStanding] = useState(false);
  const [uploadingHorizontal, setUploadingHorizontal] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: appSettings } = useQuery({
    queryKey: ["/api/admin/app-settings"],
  });

  const updateStandingLogoMutation = useMutation({
    mutationFn: async (logoUrl: string) => {
      const response = await apiRequest("/api/admin/logo-standing", "POST", { logoUrl });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Logo Stående uppdaterad",
        description: "Den nya logotypen kommer att visas på inloggningssidan",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/app-settings"] });
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error) => {
      toast({
        title: "Fel vid uppdatering",
        description: "Kunde inte spara den stående logotypen. Försök igen.",
        variant: "destructive",
      });
      console.error("Error updating standing logo:", error);
    },
  });

  const updateHorizontalLogoMutation = useMutation({
    mutationFn: async (logoUrl: string) => {
      const response = await apiRequest("/api/admin/logo-horizontal", "POST", { logoUrl });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Logo Liggande uppdaterad",
        description: "Den nya logotypen kommer att visas i navigationsmenyn",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/app-settings"] });
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error) => {
      toast({
        title: "Fel vid uppdatering",
        description: "Kunde inte spara den liggande logotypen. Försök igen.",
        variant: "destructive",
      });
      console.error("Error updating horizontal logo:", error);
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>, type: 'standing' | 'horizontal') => {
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

    if (type === 'standing') {
      setUploadingStanding(true);
    } else {
      setUploadingHorizontal(true);
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (type === 'standing') {
        updateStandingLogoMutation.mutate(result);
        setUploadingStanding(false);
      } else {
        updateHorizontalLogoMutation.mutate(result);
        setUploadingHorizontal(false);
      }
    };
    
    reader.onerror = () => {
      if (type === 'standing') {
        setUploadingStanding(false);
      } else {
        setUploadingHorizontal(false);
      }
      toast({
        title: "Fel vid uppladdning",
        description: "Kunde inte läsa filen. Försök igen.",
        variant: "destructive",
      });
    };
    
    reader.readAsDataURL(file);
  };

  const removeStandingLogo = () => {
    updateStandingLogoMutation.mutate("");
  };

  const removeHorizontalLogo = () => {
    updateHorizontalLogoMutation.mutate("");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Standing Logo for Login Page */}
      <Card>
        <CardHeader>
          <CardTitle>Logo Stående (Inloggningssida)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            <div className="w-20 h-24 mx-auto rounded overflow-hidden bg-gray-100 flex items-center justify-center">
              {appSettings?.logoStandingUrl ? (
                <img 
                  src={appSettings.logoStandingUrl} 
                  alt="Logo Stående" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-forest flex items-center justify-center text-white font-bold text-lg">
                  AH
                </div>
              )}
            </div>
            
            {appSettings?.logoStandingUrl && (
              <Button 
                variant="outline" 
                onClick={removeStandingLogo}
                disabled={updateStandingLogoMutation.isPending}
                className="w-full"
                size="sm"
              >
                Återställ till standard
              </Button>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="standing-logo-upload">Ladda upp ny stående logotyp</Label>
            <Input
              id="standing-logo-upload"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, 'standing')}
              disabled={uploadingStanding || updateStandingLogoMutation.isPending}
            />
            <p className="text-xs text-gray-500">
              Rekommenderat format: Stående/vertikal orientering. Max storlek: 2MB.
            </p>
          </div>
          
          {(uploadingStanding || updateStandingLogoMutation.isPending) && (
            <p className="text-sm text-gray-600 text-center">Laddar upp...</p>
          )}
        </CardContent>
      </Card>

      {/* Horizontal Logo for Navbar */}
      <Card>
        <CardHeader>
          <CardTitle>Logo Liggande (Navigationsmenyn)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            <div className="w-24 h-16 mx-auto rounded overflow-hidden bg-gray-100 flex items-center justify-center">
              {appSettings?.logoHorizontalUrl ? (
                <img 
                  src={appSettings.logoHorizontalUrl} 
                  alt="Logo Liggande" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-forest flex items-center justify-center text-white font-bold text-sm">
                  HUNTBOOK
                </div>
              )}
            </div>
            
            {appSettings?.logoHorizontalUrl && (
              <Button 
                variant="outline" 
                onClick={removeHorizontalLogo}
                disabled={updateHorizontalLogoMutation.isPending}
                className="w-full"
                size="sm"
              >
                Återställ till standard
              </Button>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="horizontal-logo-upload">Ladda upp ny liggande logotyp</Label>
            <Input
              id="horizontal-logo-upload"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, 'horizontal')}
              disabled={uploadingHorizontal || updateHorizontalLogoMutation.isPending}
            />
            <p className="text-xs text-gray-500">
              Rekommenderat format: Liggande/horisontell orientering. Max storlek: 2MB.
            </p>
          </div>
          
          {(uploadingHorizontal || updateHorizontalLogoMutation.isPending) && (
            <p className="text-sm text-gray-600 text-center">Laddar upp...</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}