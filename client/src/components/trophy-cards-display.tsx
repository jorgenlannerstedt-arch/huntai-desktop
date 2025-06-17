import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TrophyCard {
  id: number;
  species: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export default function TrophyCardsDisplay() {
  const { toast } = useToast();
  
  const { data: trophyCards = [], isLoading, refetch } = useQuery<TrophyCard[]>({
    queryKey: ["/api/admin/trophy-cards"],
  });

  const handleDelete = async (species: string) => {
    try {
      const response = await fetch(`/api/admin/trophy-cards/${species}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Misslyckades att ta bort jaktminneskort");
      }

      toast({
        title: "Framgång",
        description: `Jaktminneskort för ${species} har tagits bort`,
      });

      refetch();
    } catch (error) {
      toast({
        title: "Fel",
        description: error instanceof Error ? error.message : "Okänt fel",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Befintliga Jaktminneskort</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Laddar...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Befintliga Jaktminneskort ({trophyCards.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {trophyCards.length === 0 ? (
          <p className="text-muted-foreground">Inga jaktminneskort uppladdade ännu.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trophyCards.map((card) => (
              <div key={card.id} className="border rounded-lg p-4 space-y-2">
                <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={card.imageUrl}
                    alt={card.species}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-center">
                  <h3 className="font-semibold">{card.species}</h3>
                  <p className="text-sm text-muted-foreground">
                    Skapad: {new Date(card.createdAt).toLocaleDateString('sv-SE')}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(card.species)}
                  className="w-full"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Ta bort
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}