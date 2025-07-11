import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function MobileLogoUpload() {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: logo } = useQuery({
    queryKey: ["/api/logo-mobile"],
  });

  const updateMobileLogoMutation = useMutation({
    mutationFn: async (logoUrl: string) => {
      const response = await apiRequest("/api/admin/logo-mobile", "POST", { logoUrl });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Mobil Logo uppdaterad",
        description: "Den nya logotypen kommer att visas i mobilgränssnittet",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/logo-mobile"] });
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error) => {
      toast({
        title: "Fel vid uppdatering",
        description: "Kunde inte spara den mobila logotypen. Försök igen.",
        variant: "destructive",
      });
      console.error("Error updating mobile logo:", error);
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Fel filtyp",
        description: "Välj en giltig bildfil (JPG, PNG, SVG)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Filen är för stor",
        description: "Maxstorlek är 5MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      updateMobileLogoMutation.mutate(result);
      setUploading(false);
    };
    reader.onerror = () => {
      toast({
        title: "Fel vid filläsning",
        description: "Kunde inte läsa filen. Försök igen.",
        variant: "destructive",
      });
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Mobil Logo</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {logo?.logoUrl && (
            <div className="space-y-2">
              <img 
                src={logo.logoUrl} 
                alt="Mobil logo" 
                className="h-8 w-auto border border-gray-200 rounded p-1 bg-white"
              />
            </div>
          )}

          <div>
            <Input
              id="mobile-logo"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="text-xs"
            />
            <p className="text-xs text-gray-500 mt-1">
              120x40px. Max 5MB. JPG, PNG, SVG
            </p>
          </div>

          {uploading && (
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 border-2 border-forest border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs text-gray-600">Laddar upp...</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}