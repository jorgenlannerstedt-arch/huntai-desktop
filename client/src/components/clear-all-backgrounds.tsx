import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Trash2, RefreshCw } from "lucide-react";

export default function ClearAllBackgrounds() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clearMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/clear-all-backgrounds', {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Rensning misslyckades');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Clear all background-related cache
      queryClient.invalidateQueries({ queryKey: ['/api/admin/landing-background'] });
      queryClient.invalidateQueries({ queryKey: ['/api/landing-background'] });
      queryClient.invalidateQueries({ queryKey: ['/api/hunt-list-background'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/background-image'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/property-background'] });
      
      // Remove from cache completely
      queryClient.removeQueries({ queryKey: ['/api/landing-background'] });
      queryClient.removeQueries({ queryKey: ['/api/hunt-list-background'] });
      queryClient.removeQueries({ queryKey: ['/api/admin/background-image'] });
      queryClient.removeQueries({ queryKey: ['/api/admin/property-background'] });
      
      toast({
        title: "Alla bakgrundsbilder rensade",
        description: "Alla fotobakgrunder har tagits bort. Endast illustrationer kvarstår.",
      });
      
      // Force page reload to clear any cached images
      setTimeout(() => window.location.reload(), 1000);
    },
    onError: (error: Error) => {
      toast({
        title: "Rensning misslyckades",
        description: error.message || "Ett oväntat fel uppstod vid rensning av bakgrundsbilder.",
        variant: "destructive",
      });
    },
  });

  const handleClearAll = () => {
    if (window.confirm('Är du säker på att du vill rensa alla bakgrundsbilder? Detta tar bort alla fotobakgrunder och behåller endast illustrationer.')) {
      clearMutation.mutate();
    }
  };

  return (
    <Card className="border-red-200 bg-red-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-700">
          <Trash2 className="h-5 w-5" />
          Rensa alla fotobakgrunder
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-red-600">
          Ta bort alla uppladdade fotobakgrunder och behåll endast illustrationer. 
          Detta påverkar alla sidor (inloggning, jaktlista, jaktmarker, etc).
        </p>
        <Button
          onClick={handleClearAll}
          disabled={clearMutation.isPending}
          variant="destructive"
          className="w-full"
        >
          {clearMutation.isPending ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Rensar...
            </>
          ) : (
            <>
              <Trash2 className="h-4 w-4 mr-2" />
              Rensa alla fotobakgrunder
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}