import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, User, Phone, Mail, CheckCircle } from "lucide-react";
import Navigation from "@/components/navigation";

interface GuestInvitation {
  id: number;
  propertyId: number;
  guestName: string;
  guestPhone?: string;
  guestEmail?: string;
  qrCode: string;
  huntStartDate: string;
  huntEndDate: string;
  isActive: boolean;
  usedAt?: string;
  createdAt: string;
  expiresAt: string;
}

export default function GuestAccessPage() {
  const [, params] = useRoute("/guest-access/:qrCode");
  const [invitation, setInvitation] = useState<GuestInvitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInvitation = async () => {
      if (!params?.qrCode) return;

      try {
        const response = await fetch(`/api/guest-access/${params.qrCode}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Kunde inte hämta inbjudan');
        }

        const data = await response.json();
        setInvitation(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchInvitation();
  }, [params?.qrCode]);

  if (loading) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Laddar gästjägarinbjudan...</p>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <CardTitle className="text-red-600">Inbjudan kunde inte hittas</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-gray-600 mb-4">{error}</p>
              <p className="text-sm text-gray-500">
                Kontrollera att QR-koden är korrekt eller kontakta den som bjöd in dig.
              </p>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (!invitation) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <CardTitle>Ingen inbjudan hittades</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-gray-600">Ingen giltig inbjudan kunde hittas för denna QR-kod.</p>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const startDate = new Date(invitation.huntStartDate);
  const endDate = new Date(invitation.huntEndDate);
  const now = new Date();
  const isActive = now >= startDate && now <= endDate;
  const isUpcoming = now < startDate;

  return (
    <>
      <Navigation />
      <div className="container mx-auto p-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-orange-600" />
            </div>
            <CardTitle className="text-2xl">Välkommen som gästjägare!</CardTitle>
            <p className="text-gray-600">Du har fått tillgång till jaktmarken</p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Guest Information */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <User className="h-5 w-5 text-orange-600" />
                Gästinformation
              </h3>
              <div className="space-y-2">
                <p><span className="font-medium">Namn:</span> {invitation.guestName}</p>
                {invitation.guestPhone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-500" />
                    {invitation.guestPhone}
                  </p>
                )}
                {invitation.guestEmail && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-gray-500" />
                    {invitation.guestEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Hunt Period */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-orange-600" />
                Jaktperiod
              </h3>
              <div className="space-y-2">
                <p><span className="font-medium">Start:</span> {startDate.toLocaleString('sv-SE')}</p>
                <p><span className="font-medium">Slut:</span> {endDate.toLocaleString('sv-SE')}</p>
                <div className="mt-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    isActive ? 'bg-green-100 text-green-800' :
                    isUpcoming ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {isActive ? 'Jaktperiod är aktiv' : isUpcoming ? 'Jaktperiod startar snart' : 'Jaktperiod avslutad'}
                  </span>
                </div>
              </div>
            </div>

            {/* Status and Instructions */}
            <div className="bg-orange-50 rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-600" />
                Instruktioner
              </h3>
              {isActive ? (
                <div className="space-y-2 text-sm">
                  <p className="text-green-700 font-medium">✓ Du har nu tillgång till jaktmarken</p>
                  <p>Du kan nu jaga på den angivna jaktmarken under den aktiva perioden.</p>
                  <p>Följ alltid lokala jaktregler och säkerhetsföreskrifter.</p>
                </div>
              ) : isUpcoming ? (
                <div className="space-y-2 text-sm">
                  <p className="text-blue-700 font-medium">⏳ Jaktperioden har inte startat än</p>
                  <p>Kom tillbaka när jaktperioden har startat för att få tillgång.</p>
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <p className="text-gray-700 font-medium">⏰ Jaktperioden har avslutats</p>
                  <p>Denna inbjudan är inte längre giltig.</p>
                </div>
              )}
            </div>

            {invitation.usedAt && (
              <div className="text-center text-sm text-gray-500">
                Inbjudan använd: {new Date(invitation.usedAt).toLocaleString('sv-SE')}
              </div>
            )}

            <div className="text-center">
              <Button 
                onClick={() => window.location.href = '/'}
                variant="outline"
              >
                Tillbaka till Huntbook
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}