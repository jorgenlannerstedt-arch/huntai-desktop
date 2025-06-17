import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SPECIES_OPTIONS } from "@shared/schema";

export default function WorkingTrophyUpload() {
  const { toast } = useToast();
  const [selectedSpecies, setSelectedSpecies] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedSpecies) {
      toast({
        title: "Fel",
        description: !selectedSpecies ? "Välj en art först" : "Välj en fil",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    console.log("Starting upload for:", selectedSpecies);

    try {
      // Step 1: Upload image
      console.log("Uploading image file...");
      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!uploadResponse.ok) {
        throw new Error("Bilduppladdning misslyckades");
      }

      const uploadData = await uploadResponse.json();
      console.log("Upload successful:", uploadData);
      
      if (!uploadData.imageUrl) {
        throw new Error("Ingen bild-URL returnerad");
      }

      // Step 2: Create trophy card - exact copy of working method
      console.log("Creating trophy card...");
      const createResponse = await fetch("/api/admin/trophy-cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          species: selectedSpecies,
          imageUrl: uploadData.imageUrl,
        }),
        credentials: "include",
      });

      console.log("Create response status:", createResponse.status);

      if (!createResponse.ok) {
        const errorText = await createResponse.text();
        console.error("Trophy creation error:", errorText);
        throw new Error(`Jaktminneskort-skapande misslyckades: ${errorText}`);
      }

      const result = await createResponse.json();
      console.log("Trophy card created:", result);

      toast({
        title: "Framgång",
        description: `Jaktminneskort för ${selectedSpecies} har sparats`,
      });

      setSelectedSpecies("");
      // Clear the file input
      const fileInput = event.target;
      if (fileInput) {
        fileInput.value = '';
      }

      // Force cache invalidation for trophy cards
      import('@/lib/queryClient').then(({ queryClient }) => {
        queryClient.invalidateQueries({ queryKey: ["/api/trophy-cards"] });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/trophy-cards"] });
      });

      // Force page reload to clear all cached images
      setTimeout(() => {
        window.location.reload();
      }, 1000);

    } catch (error) {
      console.error("Upload process error:", error);
      toast({
        title: "Fel",
        description: error instanceof Error ? error.message : "Okänt fel",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ladda upp trofékort (179x179 pixlar)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Välj art</Label>
          <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
            <SelectTrigger>
              <SelectValue placeholder="Välj en art..." />
            </SelectTrigger>
            <SelectContent>
              {SPECIES_OPTIONS.map((species) => (
                <SelectItem key={species} value={species}>
                  {species}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Trofékort-bild</Label>
          <Input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            disabled={isUploading || !selectedSpecies}
          />
        </div>

        {isUploading && (
          <div className="text-sm text-muted-foreground">
            Laddar upp {selectedSpecies}...
          </div>
        )}
      </CardContent>
    </Card>
  );
}