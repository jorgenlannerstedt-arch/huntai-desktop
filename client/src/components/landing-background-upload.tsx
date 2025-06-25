import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Upload, Image } from "lucide-react";

export default function LandingBackgroundUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: currentImage } = useQuery<{ imageUrl?: string }>({
    queryKey: ["/api/admin/landing-background"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch('/api/admin/landing-background', {
        method: 'POST',
        body: formData,
        credentials: 'include', // Include cookies for authentication
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Misslyckades att ladda upp loginbild');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log('Upload successful:', data);
      
      // Invalidate all background-related queries
      queryClient.invalidateQueries({ queryKey: ["/api/admin/landing-background"] });
      queryClient.invalidateQueries({ queryKey: ["/api/landing-background"] });
      
      // Remove from cache completely to force refresh
      queryClient.removeQueries({ queryKey: ["/api/landing-background"] });
      queryClient.removeQueries({ queryKey: ["/api/admin/landing-background"] });
      
      toast({
        title: "Framgång",
        description: "Loginbild uppladdad och sparad!",
      });
      setSelectedFile(null);
      setPreviewUrl(null);
      
      // Force a page reload after a short delay to show the new background
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: "Fel",
          description: "Bilden är för stor. Maximal storlek är 5MB.",
          variant: "destructive",
        });
        return;
      }
      
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      console.log('Starting upload for file:', selectedFile.name);
      uploadMutation.mutate(selectedFile);
    }
  };

  const removeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/landing-background', {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Borttagning misslyckades');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/landing-background"] });
      queryClient.invalidateQueries({ queryKey: ["/api/landing-background"] });
      queryClient.removeQueries({ queryKey: ["/api/landing-background"] });
      queryClient.removeQueries({ queryKey: ["/api/admin/landing-background"] });
      
      toast({
        title: "Bakgrundsbild borttagen",
        description: "Loginbakgrunden har återställts till illustration.",
      });
      
      setTimeout(() => window.location.reload(), 1000);
    },
    onError: (error: Error) => {
      toast({
        title: "Borttagning misslyckades",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5" />
          Ladda upp bakgrundsbild för loginssidan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Image */}
        {currentImage?.imageUrl && (
          <div>
            <Label className="text-sm font-medium">Nuvarande loginbild:</Label>
            <div className="mt-2 relative">
              <img
                src={currentImage.imageUrl}
                alt="Nuvarande loginbild"
                className="w-full h-32 object-cover rounded-lg border"
              />
            </div>
          </div>
        )}

        {/* File Input */}
        <div>
          <Label htmlFor="landing-upload" className="text-sm font-medium">
            Välj ny bakgrundsbild för loginssidan
          </Label>
          <Input
            id="landing-upload"
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="mt-2"
          />
          <p className="text-xs text-gray-500 mt-1">
            Tillåtna format: JPG, PNG, WEBP. Max storlek: 5MB
          </p>
        </div>

        {/* Preview */}
        {previewUrl && (
          <div>
            <Label className="text-sm font-medium">Förhandsgranskning:</Label>
            <div className="mt-2 relative">
              <img
                src={previewUrl}
                alt="Förhandsgranskning"
                className="w-full h-32 object-cover rounded-lg border"
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploadMutation.isPending}
            className="flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploadMutation.isPending ? "Laddar upp..." : "Ladda upp bakgrundsbild"}
          </Button>
          
          {currentImage?.imageUrl && (
            <Button
              onClick={() => removeMutation.mutate()}
              disabled={removeMutation.isPending}
              variant="destructive"
              className="flex items-center gap-2"
            >
              {removeMutation.isPending ? "Tar bort..." : "Ta bort bakgrundsbild"}
            </Button>
          )}
          
          {selectedFile && (
            <Button
              variant="outline"
              onClick={() => {
                setSelectedFile(null);
                setPreviewUrl(null);
              }}
            >
              Avbryt
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}