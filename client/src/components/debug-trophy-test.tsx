import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DebugTrophyTest() {
  const [status, setStatus] = useState<string>("Redo att testa");

  const testAPI = async () => {
    try {
      setStatus("Testar jaktminneskort API...");
      console.log("Starting jaktminneskort API test");

      const response = await fetch("/api/admin/trophy-cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          species: "älg",
          imageUrl: "data:image/jpeg;base64,test123",
        }),
        credentials: "include",
      });

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (response.ok) {
        const result = await response.json();
        console.log("Success:", result);
        setStatus(`Lyckades! Status: ${response.status}`);
      } else {
        const errorText = await response.text();
        console.error("Error:", errorText);
        setStatus(`Fel: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      console.error("Exception:", error);
      setStatus(`Exception: ${error}`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Debug API Test</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>Status: {status}</div>
        <Button onClick={testAPI}>
          Testa API
        </Button>
      </CardContent>
    </Card>
  );
}