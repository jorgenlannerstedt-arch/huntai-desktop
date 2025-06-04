import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

export default function ProfileImageUpload() {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const updateProfileMutation = useMutation({
    mutationFn: async (profileImageUrl: string) => {
      const response = await apiRequest("/api/auth/profile/update", "POST", { profileImageUrl });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Profilbild uppdaterad",
        description: "Din nya profilbild har sparats",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      toast({
        title: "Fel vid uppdatering",
        description: "Kunde inte spara profilbilden. Försök igen.",
        variant: "destructive",
      });
      console.error("Error updating profile image:", error);
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Felaktig filtyp",
        description: "Vänligen välj en bildfil (PNG, JPG, etc.)",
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
      updateProfileMutation.mutate(result);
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

  const removeProfileImage = () => {
    updateProfileMutation.mutate("");
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Profilbild</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
            {user?.profileImageUrl ? (
              <img 
                src={user.profileImageUrl} 
                alt="Profilbild" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-hunter flex items-center justify-center text-white font-medium text-lg">
                {user?.firstName?.[0] || user?.email?.[0] || '?'}
              </div>
            )}
          </div>
          
          {user?.profileImageUrl && (
            <Button 
              variant="outline" 
              onClick={removeProfileImage}
              disabled={updateProfileMutation.isPending}
              className="w-full"
            >
              Ta bort profilbild
            </Button>
          )}
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="profile-upload">Ladda upp ny profilbild</Label>
          <Input
            id="profile-upload"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading || updateProfileMutation.isPending}
          />
          <p className="text-xs text-gray-500">
            Stödda format: PNG, JPG. Max storlek: 2MB
          </p>
        </div>
        
        {(uploading || updateProfileMutation.isPending) && (
          <p className="text-sm text-gray-600 text-center">Laddar upp...</p>
        )}
      </CardContent>
    </Card>
  );
}