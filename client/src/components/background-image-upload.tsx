import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Upload, Image } from "lucide-react";

export default function BackgroundImageUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: currentImage } = useQuery<{ imageUrl?: string }>({
    queryKey: ["/api/admin/background-image"],
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/background-image', {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Misslyckades att radera bakgrundsbild');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all related queries immediately
      queryClient.invalidateQueries({ queryKey: ["/api/admin/background-image"] });
      queryClient.invalidateQueries({ queryKey: ["/api/background-image"] });
      
      // Clear any cached images from browser
      queryClient.removeQueries({ queryKey: ["/api/admin/background-image"] });
      queryClient.removeQueries({ queryKey: ["/api/background-image"] });
      
      toast({
        title: "Framgång",
        description: "Bakgrundsbild raderad!",
      });
      
      // Force a hard refresh to clear browser image cache
      setTimeout(() => {
        window.location.reload();
      }, 500);
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch('/api/admin/background-image', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Misslyckades att ladda upp bild');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all related queries immediately
      queryClient.invalidateQueries({ queryKey: ["/api/admin/background-image"] });
      queryClient.invalidateQueries({ queryKey: ["/api/background-image"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/landing-background"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trophy-summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hunts"] });
      
      // Clear any cached images from browser
      queryClient.removeQueries({ queryKey: ["/api/admin/background-image"] });
      queryClient.removeQueries({ queryKey: ["/api/background-image"] });
      
      toast({
        title: "Framgång",
        description: "Bakgrundsbild uppladdad!",
      });
      setSelectedFile(null);
      setPreviewUrl(null);
      
      // Force a hard refresh to clear browser image cache
      setTimeout(() => {
        window.location.reload();
      }, 500);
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
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleDeleteImage = () => {
    deleteMutation.mutate();
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5" />
          Ladda upp bakgrundsbild för trofévägg
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Image */}
        {currentImage?.imageUrl && (
          <div>
            <Label className="text-sm font-medium">Nuvarande bakgrundsbild:</Label>
            <div className="mt-2 relative">
              <img
                src={`${currentImage.imageUrl}?t=${Date.now()}`}
                alt="Nuvarande bakgrundsbild"
                className="w-full h-32 object-cover rounded-lg border"
              />
              <Button
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={handleDeleteImage}
                disabled={uploadMutation.isPending || deleteMutation.isPending}
              >
                Radera
              </Button>
            </div>
          </div>
        )}

        {/* File Input */}
        <div>
          <Label htmlFor="background-upload" className="text-sm font-medium">
            Välj ny bakgrundsbild
          </Label>
          <Input
            id="background-upload"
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

        {/* Upload Button */}
        <div className="flex gap-3">
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploadMutation.isPending}
            className="flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploadMutation.isPending ? "Laddar upp..." : "Ladda upp bild"}
          </Button>
          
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