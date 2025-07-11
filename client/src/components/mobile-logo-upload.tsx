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
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Mobil Logo</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="mobile-logo">Ladda upp mobil logo</Label>
            <Input
              id="mobile-logo"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="mt-2"
            />
            <p className="text-sm text-gray-500 mt-1">
              Rekommenderad storlek: 120x40px. Max 5MB. Stöds: JPG, PNG, SVG
            </p>
          </div>

          {logo?.logoUrl && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Nuvarande mobil logo:</p>
              <img 
                src={logo.logoUrl} 
                alt="Current mobile logo" 
                className="h-10 w-auto border border-gray-200 rounded p-2 bg-white"
              />
            </div>
          )}

          {uploading && (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm text-gray-600">Laddar upp...</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}