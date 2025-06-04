import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-sage flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6 text-center">
          <div className="flex items-center justify-center mb-6">
            <svg className="w-16 h-16 text-forest" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
            </svg>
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
              Börja bygga din trofé vägg idag
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
