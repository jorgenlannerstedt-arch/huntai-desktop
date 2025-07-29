import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, MapPin, Users, Clock, Phone, Mail, Download } from "lucide-react";
import { useState } from "react";

export default function HostedHuntInvitation() {
  const { huntId } = useParams<{ huntId: string }>();
  const [location] = useLocation();
  const token = new URLSearchParams(location.split('?')[1] || '').get('token');
  const recipientId = new URLSearchParams(location.split('?')[1] || '').get('recipient');
  
  const [rsvpStatus, setRsvpStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');

  // Fetch hunt invitation data
  const { data: invitation, isLoading } = useQuery({
    queryKey: ['/api/hunt-invitations', huntId],
    enabled: !!huntId
  });

  // Fetch participants data
  const { data: participants = [] } = useQuery({
    queryKey: ['/api/hunt-invitations', huntId, 'participants'],
    enabled: !!huntId
  });

  const handleRSVP = async (response: 'accepted' | 'declined') => {
    try {
      const res = await fetch(`/api/hunt-invitations/${huntId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          response, 
          token, 
          recipientId 
        })
      });
      
      if (res.ok) {
        setRsvpStatus(response);
      }
    } catch (error) {
      console.error('RSVP error:', error);
    }
  };

  const downloadCalendar = () => {
    if (!invitation) return;
    
    const startDate = new Date(invitation.huntDate);
    const endDate = invitation.huntEndDate ? new Date(invitation.huntEndDate) : new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
    
    const formatDate = (date: Date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };
    
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Huntbase//Hunt Invitation//EN
BEGIN:VEVENT
UID:hunt-${huntId}@huntbase.se
DTSTART:${formatDate(startDate)}
DTEND:${formatDate(endDate)}
SUMMARY:${invitation.huntTitle}
DESCRIPTION:${invitation.description || 'Jaktinbjudan'}
LOCATION:${invitation.propertyName}
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invitation.huntTitle}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Laddar inbjudan...</p>
        </div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Inbjudan hittades inte</h1>
          <p className="text-gray-600">Den här inbjudan existerar inte eller har tagits bort.</p>
        </div>
      </div>
    );
  }

  const formattedDate = new Date(invitation.huntDate).toLocaleDateString('sv-SE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formattedRsvpDeadline = invitation.rsvpDeadline 
    ? new Date(invitation.rsvpDeadline).toLocaleDateString('sv-SE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : null;

  const acceptedCount = participants.filter(p => p.status === 'accepted').length;
  const totalInvited = participants.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      {/* Header with hunt image */}
      <div className="relative h-64 bg-gradient-to-r from-orange-600 to-amber-600">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative h-full flex items-center justify-center">
          <div className="text-center text-white">
            <Badge className="bg-orange-600 text-white mb-4">Save the Date</Badge>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">{invitation.huntTitle}</h1>
            <p className="text-xl opacity-90">{formattedDate}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* RSVP Section */}
        {rsvpStatus === 'pending' && (
          <Card className="mb-8 border-orange-200">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Kommer du?</CardTitle>
              {formattedRsvpDeadline && (
                <p className="text-gray-600">Svara senast {formattedRsvpDeadline}</p>
              )}
            </CardHeader>
            <CardContent className="flex gap-4 justify-center">
              <Button 
                size="lg" 
                className="bg-green-600 hover:bg-green-700"
                onClick={() => handleRSVP('accepted')}
              >
                Ja, jag kommer!
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => handleRSVP('declined')}
              >
                Nej, tyvärr
              </Button>
            </CardContent>
          </Card>
        )}

        {rsvpStatus !== 'pending' && (
          <Card className="mb-8 border-green-200 bg-green-50">
            <CardContent className="text-center py-6">
              <h3 className="text-xl font-semibold text-green-800 mb-2">
                {rsvpStatus === 'accepted' ? 'Tack för ditt svar!' : 'Vi hoppas du kan komma nästa gång'}
              </h3>
              <p className="text-green-700">
                {rsvpStatus === 'accepted' 
                  ? 'Du har bekräftat din närvaro på jakten.' 
                  : 'Du har meddelat att du inte kan komma.'}
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid md:grid-cols-2 gap-8">
          {/* Hunt Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5" />
                Jaktdetaljer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 mt-1 text-gray-500" />
                <div>
                  <p className="font-medium">{invitation.propertyName}</p>
                  {invitation.gatheringLocation && (
                    <p className="text-sm text-gray-600">{invitation.gatheringLocation}</p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-gray-500" />
                <div>
                  <p className="font-medium">
                    {invitation.huntStartTime || '06:00'} - {invitation.huntEndTime || '18:00'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-gray-500" />
                <p>{acceptedCount} av {totalInvited} har svarat</p>
              </div>

              {invitation.description && (
                <div className="pt-4 border-t">
                  <p className="text-gray-700 whitespace-pre-line">{invitation.description}</p>
                </div>
              )}

              <Button onClick={downloadCalendar} variant="outline" className="w-full">
                <Download className="w-4 h-4 mr-2" />
                Lägg till i kalender
              </Button>
            </CardContent>
          </Card>

          {/* Contact & Actions */}
          <div className="space-y-6">
            {/* Hunt Leader Contact */}
            {invitation.huntLeaderName && (
              <Card>
                <CardHeader>
                  <CardTitle>Kontakta jaktledaren</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="font-medium">{invitation.huntLeaderName}</p>
                  
                  {invitation.huntLeaderPhone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <a 
                        href={`tel:${invitation.huntLeaderPhone}`}
                        className="text-blue-600 hover:underline"
                      >
                        {invitation.huntLeaderPhone}
                      </a>
                    </div>
                  )}
                  
                  {invitation.huntLeaderEmail && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <a 
                        href={`mailto:${invitation.huntLeaderEmail}`}
                        className="text-blue-600 hover:underline"
                      >
                        {invitation.huntLeaderEmail}
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Participants List */}
            <Card>
              <CardHeader>
                <CardTitle>Deltagare</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {participants.map((participant, index) => (
                    <div key={index} className="flex justify-between items-center py-2 border-b last:border-b-0">
                      <span className="font-medium">{participant.recipientName}</span>
                      <Badge variant={
                        participant.status === 'accepted' ? 'default' : 
                        participant.status === 'declined' ? 'destructive' : 
                        'secondary'
                      }>
                        {participant.status === 'accepted' ? 'Kommer' :
                         participant.status === 'declined' ? 'Kommer ej' :
                         'Väntar svar'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Additional Information */}
        {(invitation.drivingInstructions || invitation.securityRules || invitation.additionalNotes) && (
          <div className="mt-8 grid md:grid-cols-2 gap-6">
            {invitation.drivingInstructions && (
              <Card>
                <CardHeader>
                  <CardTitle>Vägbeskrivning</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-gray-700">{invitation.drivingInstructions}</p>
                </CardContent>
              </Card>
            )}

            {invitation.securityRules && (
              <Card>
                <CardHeader>
                  <CardTitle>Säkerhetsregler</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-gray-700">{invitation.securityRules}</p>
                </CardContent>
              </Card>
            )}

            {invitation.additionalNotes && (
              <Card>
                <CardHeader>
                  <CardTitle>Ytterligare information</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-gray-700">{invitation.additionalNotes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500">
          <p>Inbjudan skapad i Huntbase</p>
        </div>
      </div>
    </div>
  );
}