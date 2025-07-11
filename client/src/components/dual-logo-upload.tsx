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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:col-span-2">
      {/* Standing Logo for Login Page */}
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Logo Stående</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            <div className="text-center">
              <div className="w-16 h-20 mx-auto rounded overflow-hidden bg-gray-100 flex items-center justify-center">
                {appSettings?.logoStandingUrl ? (
                  <img 
                    src={appSettings.logoStandingUrl} 
                    alt="Logo Stående" 
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full bg-forest flex items-center justify-center text-white font-bold text-sm">
                    AH
                  </div>
                )}
              </div>
            </div>
            
            <div>
              <Input
                id="standing-logo-upload"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'standing')}
                disabled={uploadingStanding || updateStandingLogoMutation.isPending}
                className="text-xs"
              />
              <p className="text-xs text-gray-500 mt-1">
                Vertikal orientering. Max 2MB.
              </p>
            </div>
            
            {appSettings?.logoStandingUrl && (
              <Button 
                variant="outline" 
                onClick={removeStandingLogo}
                disabled={updateStandingLogoMutation.isPending}
                className="w-full text-xs"
                size="sm"
              >
                Återställ
              </Button>
            )}
            
            {(uploadingStanding || updateStandingLogoMutation.isPending) && (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-3 h-3 border-2 border-forest border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs text-gray-600">Laddar upp...</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Horizontal Logo for Navbar */}
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Logo Liggande</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            <div className="text-center">
              <div className="w-20 h-12 mx-auto rounded overflow-hidden bg-gray-100 flex items-center justify-center">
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
            </div>
            
            <div>
              <Input
                id="horizontal-logo-upload"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'horizontal')}
                disabled={uploadingHorizontal || updateHorizontalLogoMutation.isPending}
                className="text-xs"
              />
              <p className="text-xs text-gray-500 mt-1">
                Horisontell orientering. Max 2MB.
              </p>
            </div>
            
            {appSettings?.logoHorizontalUrl && (
              <Button 
                variant="outline" 
                onClick={removeHorizontalLogo}
                disabled={updateHorizontalLogoMutation.isPending}
                className="w-full text-xs"
                size="sm"
              >
                Återställ
              </Button>
            )}
            
            {(uploadingHorizontal || updateHorizontalLogoMutation.isPending) && (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-3 h-3 border-2 border-forest border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs text-gray-600">Laddar upp...</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}