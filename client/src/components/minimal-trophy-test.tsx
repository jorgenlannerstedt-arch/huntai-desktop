import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MinimalTrophyTest() {
  const [status, setStatus] = useState<string>("Redo");
  const [loading, setLoading] = useState(false);

  const testDirectTrophyCreation = async () => {
    try {
      setLoading(true);
      setStatus("Skapar jaktminneskort direkt...");
      
      const response = await fetch("/api/admin/trophy-cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          species: "älg",
          imageUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
        }),
        credentials: "include",
      });

      if (response.ok) {
        const result = await response.json();
        setStatus(`Lyckades! ID: ${result.id}`);
      } else {
        const errorText = await response.text();
        setStatus(`Fel: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      setStatus(`Exception: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Minimal Trophy Test</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>Status: {status}</div>
        <Button 
          onClick={testDirectTrophyCreation}
          disabled={loading}
        >
          {loading ? "Testar..." : "Testa Direkt Skapande"}
        </Button>
      </CardContent>
    </Card>
  );
}