import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function LogoUpload() {
  const [logo, setLogo] = useState<string | null>(localStorage.getItem('afterhunt-logo'));
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Felaktig filtyp",
        description: "Vänligen välj en bildfil (PNG, JPG, SVG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Filen är för stor",
        description: "Välj en bild som är mindre än 2MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setLogo(result);
      localStorage.setItem('afterhunt-logo', result);
      setUploading(false);
      
      toast({
        title: "Logotyp uppladdad",
        description: "Din nya logotyp har sparats och kommer att visas i applikationen",
      });
      
      // Reload the page to show the new logo everywhere
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    };
    
    reader.onerror = () => {
      setUploading(false);
      toast({
        title: "Fel vid uppladdning",
        description: "Kunde inte läsa filen. Försök igen.",
        variant: "destructive",
      });
    };
    
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogo(null);
    localStorage.removeItem('afterhunt-logo');
    toast({
      title: "Logotyp borttagen",
      description: "Standard logotypen kommer att användas",
    });
    
    // Reload the page to show the default logo
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Egen Logotyp</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {logo ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
              <img 
                src={logo} 
                alt="Uppladdad logotyp" 
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-sm text-gray-600">Din nuvarande logotyp</p>
            <Button 
              variant="outline" 
              onClick={removeLogo}
              className="w-full"
            >
              Ta bort logotyp
            </Button>
          </div>
        ) : (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-forest rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-white">AH</span>
            </div>
            <p className="text-sm text-gray-600">Standard logotyp (AH)</p>
          </div>
        )}
        
        <div className="space-y-2">
          <Label htmlFor="logo-upload">Ladda upp ny logotyp</Label>
          <Input
            id="logo-upload"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
          />
          <p className="text-xs text-gray-500">
            Stödda format: PNG, JPG, SVG. Max storlek: 2MB
          </p>
        </div>
        
        {uploading && (
          <p className="text-sm text-gray-600 text-center">Laddar upp...</p>
        )}
      </CardContent>
    </Card>
  );
}