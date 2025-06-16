import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, User, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { sv } from 'date-fns/locale';

interface GuestInvitation {
  guestName: string;
  propertyName: string;
  huntStartDate: string;
  huntEndDate: string;
  isActive: boolean;
  qrCode: string;
}

export default function GuestAccess() {
  const [match, params] = useRoute('/guest-access/:qrCode');
  const qrCode = params?.qrCode;

  const { data: invitation, isLoading, error } = useQuery<GuestInvitation>({
    queryKey: ['/api/guest-access', qrCode],
    enabled: !!qrCode,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Laddar inbjudan...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-red-200">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-2" />
            <CardTitle className="text-red-700">Inbjudan hittades inte</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-600 mb-4">
              Denna QR-kod är ogiltig eller har gått ut.
            </p>
            <p className="text-sm text-gray-500">
              Kontakta markägaren för en ny inbjudan.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isActive = invitation?.isActive ?? false;
  const startDate = invitation?.huntStartDate ? new Date(invitation.huntStartDate) : new Date();
  const endDate = invitation?.huntEndDate ? new Date(invitation.huntEndDate) : new Date();
  const now = new Date();

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 pt-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">🦌 Huntbook</h1>
          <p className="text-gray-600">Gästjägare tillgång</p>
        </div>

        {/* Main Card */}
        <Card className="mb-6">
          <CardHeader className="text-center bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-t-lg">
            <CardTitle className="text-2xl flex items-center justify-center gap-2">
              {isActive ? (
                <CheckCircle className="h-8 w-8" />
              ) : (
                <XCircle className="h-8 w-8" />
              )}
              {isActive ? 'Välkommen!' : 'Inbjudan inaktiv'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-6">
              {/* Guest Info */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <User className="h-6 w-6 text-gray-500" />
                <div>
                  <p className="font-medium text-gray-900">{invitation?.guestName}</p>
                  <p className="text-sm text-gray-600">Gästjägare</p>
                </div>
              </div>

              {/* Property Info */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <MapPin className="h-6 w-6 text-gray-500" />
                <div>
                  <p className="font-medium text-gray-900">{invitation.propertyName}</p>
                  <p className="text-sm text-gray-600">Jaktmark</p>
                </div>
              </div>

              {/* Date Range */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Calendar className="h-6 w-6 text-gray-500" />
                <div>
                  <p className="font-medium text-gray-900">Jaktperiod</p>
                  <p className="text-sm text-gray-600">
                    {format(startDate, 'PPP', { locale: sv })} - {format(endDate, 'PPP', { locale: sv })}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Clock className="h-6 w-6 text-gray-500" />
                <div>
                  <p className="font-medium text-gray-900">Status</p>
                  <Badge 
                    variant={isActive ? "default" : "destructive"}
                    className={isActive ? "bg-green-100 text-green-800" : ""}
                  >
                    {isActive ? 'Aktiv tillgång' : 'Inaktiv'}
                  </Badge>
                </div>
              </div>

              {/* Instructions */}
              {isActive && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-medium text-green-800 mb-2">Instruktioner:</h3>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• Du har nu tillgång till jaktmarken under den angivna perioden</li>
                    <li>• Följ alltid säkerhetsregler och lokala jaktriktlinjer</li>
                    <li>• Respektera naturen och andra jägare</li>
                    <li>• Kontakta markägaren vid frågor</li>
                  </ul>
                </div>
              )}

              {!isActive && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h3 className="font-medium text-red-800 mb-2">Denna inbjudan är inte längre aktiv</h3>
                  <p className="text-sm text-red-700">
                    Kontakta markägaren för en ny inbjudan eller kontrollera datumen.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p>Powered by Huntbook - Digital jaktverktyg</p>
          <p className="mt-1">Genererad: {format(new Date(), 'PPP HH:mm', { locale: sv })}</p>
        </div>
      </div>
    </div>
  );
}