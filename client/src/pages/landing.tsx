import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Logo from "@/components/logo";

export default function Landing() {
  return (
    <div className="min-h-screen bg-sage flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6 text-center">
          <div className="flex items-center justify-center mb-6">
            <Logo size="large" />
          </div>
          
          <h1 className="text-3xl font-bold text-charcoal mb-2">AfterHunt</h1>
          <p className="text-gray-600 mb-8">
            Spåra dina jaktprestationer och håll kontakt med andra jägare
          </p>
          
          <div className="space-y-4">
            <Button 
              className="w-full bg-forest hover:bg-hunter text-white"
              onClick={() => window.location.href = '/api/login'}
            >
              Logga in för att fortsätta
            </Button>
            
            <p className="text-sm text-gray-500">
              Börja bygga din trofévägg idag
            </p>
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 text-center">
              Copyright AfterHunt 2025 – Alla rättigheter förbehålles
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
