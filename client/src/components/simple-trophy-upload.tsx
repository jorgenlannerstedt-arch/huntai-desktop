import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SPECIES_OPTIONS } from "@shared/schema";

export default function SimpleTrophyUpload() {
  const { toast } = useToast();
  const [selectedSpecies, setSelectedSpecies] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  // Fetch existing trophy cards to show which species are already imported
  const { data: existingTrophyCards = [] } = useQuery({
    queryKey: ["/api/admin/trophy-cards"],
  });

  const importedSpecies = existingTrophyCards.map((card: any) => card.species);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!selectedSpecies) {
      toast({
        title: "Fel",
        description: "Välj en art först",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsUploading(true);
      console.log("Starting upload for species:", selectedSpecies);

      // Step 1: Upload image
      const formData = new FormData();
      formData.append("file", file);

      console.log("Uploading image...");
      const uploadResponse = await apiRequest("/api/admin/upload", "POST", formData);
      const uploadResult = await uploadResponse.json();
      
      const imageUrl = uploadResult.imageUrl;
      if (!imageUrl || typeof imageUrl !== 'string') {
        throw new Error("Ingen giltig bild-URL returnerad från uppladdning");
      }

      // Step 2: Create trophy card
      const trophyResponse = await apiRequest("/api/admin/trophy-cards", "POST", {
        species: selectedSpecies,
        imageUrl: imageUrl,
      });

      if (!trophyResponse) {
        throw new Error("Misslyckades att skapa jaktminneskort");
      }

      toast({
        title: "Framgång",
        description: "Jaktminneskort har sparats",
      });

      setSelectedSpecies("");
      
      // Refresh the page to show the new trophy card
      window.location.reload();

    } catch (error) {
      console.error("Upload error:", error);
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
        <CardTitle>Ladda upp trofékort</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="species-select">Välj art</Label>
          <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
            <SelectTrigger>
              <SelectValue placeholder="Välj en art..." />
            </SelectTrigger>
            <SelectContent>
              {SPECIES_OPTIONS.map((species) => {
                const isImported = importedSpecies.includes(species);
                return (
                  <SelectItem key={species} value={species}>
                    <span className={isImported ? "line-through text-gray-500" : ""}>
                      {species}
                      {isImported && " ✓"}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="file-upload">Trofékort (179x179 pixlar)</Label>
          <Input
            id="file-upload"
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