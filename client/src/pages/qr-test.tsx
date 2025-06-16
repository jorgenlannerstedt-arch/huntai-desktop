import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import QRCodeComponent from "@/components/qr-code";
import { useToast } from "@/hooks/use-toast";

export default function QRTestPage() {
  const [testUrl, setTestUrl] = useState(`${window.location.origin}/guest-access/test-demo-qr`);
  const [guestName, setGuestName] = useState("Test Gästjägare");
  const { toast } = useToast();

  const downloadQRCode = () => {
    const canvas = document.querySelector('#test-qr-canvas canvas') as HTMLCanvasElement;
    if (canvas) {
      const link = document.createElement('a');
      link.download = `qr-kod-${guestName.replace(/\s+/g, '-').toLowerCase()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast({
        title: "QR-kod nedladdad",
        description: "QR-koden har sparats som PNG-fil.",
      });
    }
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(testUrl);
    toast({
      title: "Länk kopierad",
      description: "QR-kodlänken har kopierats till urklipp.",
    });
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">QR-kod Test</h1>
        <p className="text-gray-600">
          Testa QR-kodgenerering för gästjägarinbjudningar
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>QR-kod Inställningar</CardTitle>
            <CardDescription>
              Konfigurera QR-koden för testning
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Gästjägare Namn
              </label>
              <Input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Ange gästjägarens namn"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">
                QR-kod URL
              </label>
              <Input
                value={testUrl}
                onChange={(e) => setTestUrl(e.target.value)}
                placeholder="Ange URL för QR-koden"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={copyUrl} variant="outline" className="flex-1">
                Kopiera länk
              </Button>
              <Button onClick={downloadQRCode} variant="outline" className="flex-1">
                Ladda ner QR-kod
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Genererad QR-kod</CardTitle>
            <CardDescription>
              QR-kod för {guestName}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center">
              <div id="test-qr-canvas" className="bg-white p-4 rounded-lg border-2 border-gray-200">
                <QRCodeComponent value={testUrl} size={200} />
              </div>
            </div>
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                Scanna QR-koden för att testa gästtillgång
              </p>
              <p className="text-xs text-gray-400 mt-2 break-all">
                {testUrl}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Funktionalitet</CardTitle>
          <CardDescription>
            QR-kodsystemets funktioner
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl mb-2">📱</div>
              <h3 className="font-semibold mb-2">Mobilkompatibel</h3>
              <p className="text-sm text-gray-600">
                QR-koder kan skannas med alla smartphones
              </p>
            </div>
            
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl mb-2">🔗</div>
              <h3 className="font-semibold mb-2">Direktlänk</h3>
              <p className="text-sm text-gray-600">
                Leder direkt till gästtillgångssidan
              </p>
            </div>
            
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl mb-2">⏰</div>
              <h3 className="font-semibold mb-2">Tidsbegränsad</h3>
              <p className="text-sm text-gray-600">
                Inbjudningar gäller endast under jaktperioden
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}