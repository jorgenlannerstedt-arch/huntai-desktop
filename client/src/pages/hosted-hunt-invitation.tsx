import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, Calendar, Download, ChevronDown, ChevronUp, Users, Target, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import birdsImage from "@assets/Figma/ Web Save date/images/bigbird.jpg";
import huntcenterLogo from "@assets/Figma/Huntbase_liggande.svg";
import type { HuntInvitation, HuntInvitationRecipient } from "@shared/schema";

export default function HostedHuntInvitation() {
  const { huntId } = useParams<{ huntId: string }>();
  const [location] = useLocation();
  
  // Fix URL parsing - check if location contains query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  const recipientId = urlParams.get('recipient');
  const view = urlParams.get('view'); // 'full' for full invitation, default is save-the-date
  
  const [rsvpStatus, setRsvpStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');

  // Fetch hunt invitation data
  const { data: invitation, isLoading, error } = useQuery<HuntInvitation>({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });

  // Fetch participants data
  const { data: participants = [] } = useQuery<HuntInvitationRecipient[]>({
    queryKey: [`/api/hunt-invitations/${huntId}/participants`],
    enabled: !!huntId
  });

  // Fetch property data for header image
  const { data: property } = useQuery<any>({
    queryKey: [`/api/properties/${invitation?.propertyId}`],
    enabled: !!invitation?.propertyId
  });

  const handleRSVP = async (response: 'accepted' | 'declined') => {
    try {
      console.log('🔍 RSVP attempt:', { response, huntId, recipientId });
      
      const res = await fetch(`/api/hunt-invitations/${huntId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          response, 
          token, 
          recipientId 
        })
      });
      
      const data = await res.json();
      console.log('🔍 RSVP response:', data);
      
      if (res.ok) {
        setRsvpStatus(response);
      } else {
        alert(data.error || `Fel vid svar på inbjudan: ${data.message || 'Okänt fel'}`);
      }
    } catch (error) {
      console.error('🔍 RSVP error:', error);
      alert('Fel vid svar på inbjudan. Försök igen.');
    }
  };

  // Helper functions
  const formatDate = (huntDate?: Date | string, huntEndDate?: Date | string) => {
    if (!huntDate) return '';
    
    const start = typeof huntDate === 'string' ? new Date(huntDate) : huntDate;
    const end = huntEndDate ? (typeof huntEndDate === 'string' ? new Date(huntEndDate) : huntEndDate) : null;
    
    if (end && start.toDateString() !== end.toDateString()) {
      const startDay = start.getDate();
      const endDay = end.getDate();
      const month = start.toLocaleDateString('sv-SE', { month: 'long' });
      const year = start.getFullYear();
      return `${startDay}-${endDay} ${month} ${year}`;
    }
    
    return start.toLocaleDateString('sv-SE', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  const formatDateForCalendar = (date?: Date | string) => {
    if (!date) return '';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toISOString().split('T')[0].replace(/-/g, '');
  };

  // Generate ICS file for calendar
  const generateICSFile = () => {
    if (!invitation) return null;
    
    const startDate = formatDateForCalendar(invitation.huntDate || '');
    const endDate = invitation.huntEndDate ? formatDateForCalendar(invitation.huntEndDate) : startDate;
    
    // For all-day events, the end date should be the next day
    const actualEndDate = endDate === startDate 
      ? formatDateForCalendar(new Date(new Date(invitation.huntDate || '').getTime() + 24*60*60*1000))
      : formatDateForCalendar(new Date(new Date(invitation.huntEndDate || '').getTime() + 24*60*60*1000));
    
    const title = invitation.title || 'Jakt';
    const description = invitation.description || '';
    const location = property?.name || '';
    const organizer = invitation.huntLeaderName || '';
    
    const organizerEmail = invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0
      ? invitation.huntHosts[0].email
      : invitation?.huntLeaderEmail || '';

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Huntcenter//Hunt Invitation//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:hunt-${invitation.id}-${Date.now()}@huntcenter.se
DTSTART;VALUE=DATE:${startDate}
DTEND;VALUE=DATE:${actualEndDate}
SUMMARY:${title}
DESCRIPTION:${description}
LOCATION:${location}
ORGANIZER;CN=${organizer}${organizerEmail ? `:MAILTO:${organizerEmail}` : ''}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`;

    return icsContent;
  };

  // Handle Save the Date button click to download .ics file
  const handleSaveTheDate = () => {
    const icsContent = generateICSFile();
    if (!icsContent) return;
    
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jakt-${invitation?.title?.replace(/[^a-zA-Z0-9]/g, '-') || 'bergvik'}-${formatDateForCalendar(invitation?.huntDate || '')}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="flex justify-center items-center min-h-screen">Laddar inbjudan...</div>;
  }

  if (error) {
    return <div className="flex justify-center items-center min-h-screen text-red-500">Fel vid laddning av inbjudan</div>;
  }

  if (!invitation) {
    return <div className="flex justify-center items-center min-h-screen">Inbjudan kunde inte hittas</div>;
  }

  // Render full invitation view using FLOWING layout (same as save-the-date)
  const isFullView = view === 'full';
  
  if (isFullView) {
    return (
      <div className="save-the-date-container full-invitation-flow">
        {/* Background */}
        <div className="background-layer"></div>
        
        {/* Header image */}
        <img 
          src={(property as any)?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
          className="header-image" 
          alt="Hunting property"
        />
        
        {/* INBJUDAN TILL JAKT text positioned below image */}
        <div className="save-the-date-badge">
          <span className="save-the-date-text">INBJUDAN TILL JAKT</span>
        </div>
        
        {/* Main date */}
        <div className="main-date">
          {formatDate(invitation?.huntDate || '', invitation?.huntEndDate || '') || '29-30 augusti 2025'}
        </div>
        
        {/* Hunt title */}
        <div className="hunt-title">
          {invitation.title || 'Klövviltsjakt på Bergvik'}
        </div>
        
        {/* Hunt location */}
        {property && (
          <div className="hunt-location">
            <div className="location-label">Jaktmark:</div>
            <div className="location-property">{property.name}</div>
            <div className="location-address">{property.address || ''}</div>
          </div>
        )}
        
        {/* Description */}
        <div className="hunt-description">
          {invitation.description || `Vi hoppas att få se dig på som gäst på klövviltsjakt på Bergviks gård. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.

Varmt välkommen!`}
        </div>

        {/* FLOWING sections start here - positioned sequentially */}
        
        {/* Hunt schedule section */}
        <div className="content-section">
          <div className="section-title">JAKTENS PROGRAM</div>
          <div>
            {invitation?.huntDayConfigs && Array.isArray(invitation.huntDayConfigs) ? 
              invitation.huntDayConfigs.map((dayConfig: any, index: number) => (
                <div key={index} className="day-config">
                  <div className="day-header">
                    {new Date(dayConfig.date).toLocaleDateString('sv-SE', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long'
                    }).replace(/^\w/, (c: string) => c.toUpperCase())}
                  </div>
                  <div className="day-details">
                    <strong>{dayConfig.time}</strong> - {dayConfig.meetingPoint}
                    {dayConfig.googleMapsAddress && (
                      <div className="meeting-address">{dayConfig.googleMapsAddress}</div>
                    )}
                    {dayConfig.drivingInstructions && (
                      <div className="driving-instructions">{dayConfig.drivingInstructions}</div>
                    )}
                  </div>
                </div>
              )) : null
            }
          </div>
        </div>

        {/* What we hunt section */}
        {invitation?.allowedAnimals && (
          <div className="content-section">
            <div className="section-title">VI JAGAR</div>
            <div className="section-content">
              {invitation.allowedAnimals}
            </div>
          </div>
        )}

        {/* Radio section */}
        {invitation?.radioFrequency && (
          <div className="content-section">
            <div className="section-title">RADIO</div>
            <div className="section-content">
              Frekvens: {invitation.radioFrequency}
            </div>
          </div>
        )}

        {/* Safety section */}
        {invitation?.securityDetails && (
          <div className="content-section">
            <div className="section-title">SÄKERHET OCH REGLER</div>
            <div className="section-content safety-details">
              {invitation.securityDetails.split('\n').map((line: string, index: number) => (
                <div key={index} className="safety-line">{line}</div>
              ))}
            </div>
          </div>
        )}

        {/* Additional notes */}
        {invitation?.additionalNotes && (
          <div className="content-section">
            <div className="section-title">YTTERLIGARE INFORMATION</div>
            <div className="section-content">
              {invitation.additionalNotes}
            </div>
          </div>
        )}

        {/* RSVP section */}
        <div className="content-section rsvp-section">
          <div className="section-divider"></div>
          <div className="section-title">DITT SVAR</div>
          
          <div className="action-buttons">
            {rsvpStatus === 'pending' && (
              <>
                <button 
                  className="action-button rsvp-accept-btn"
                  onClick={() => handleRSVP('accepted')}
                >
                  Ja, deltar gärna
                </button>
                <button 
                  className="action-button rsvp-decline-btn"
                  onClick={() => handleRSVP('declined')}
                >
                  Nej, kan tyvärr inte
                </button>
              </>
            )}
            {rsvpStatus !== 'pending' && (
              <div className="rsvp-status">
                {rsvpStatus === 'accepted' ? (
                  <div className="status-accepted">Du har tackat ja till inbjudan</div>
                ) : (
                  <div className="status-declined">Du har tackat nej till inbjudan</div>
                )}
              </div>
            )}
          </div>

          {/* Comment text box */}
          <div className="rsvp-comment-section">
            <textarea 
              className="rsvp-comment-box"
              placeholder="Lämna gärna en kommentar..."
              rows={3}
            />
          </div>

          {/* Attendees section with green checkmarks */}
          {participants && participants.filter((p: any) => p.status === 'accepted').length > 0 && (
            <div className="attendees-list-section">
              <h3 className="attendee-title">Deltagare som tackat ja</h3>
              <div className="attendees-list">
                {participants
                  .filter((p: any) => p.status === 'accepted')
                  .map((participant: any, index: number) => (
                    <div key={index} className="attendee-item">
                      <Check className="checkmark-icon" size={16} />
                      {participant.recipientName || participant.recipientEmail}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Host signatures section */}
        <div className="host-section-bottom">
          <div className="host-greeting">
            Med vänliga hälsningar,
          </div>
          <div className="host-signatures">
            {invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0 ? (
              invitation.huntHosts.map((host: any, index: number) => (
                <div key={index} className="host-signature">
                  <div className="host-name">{host.firstName} {host.lastName}</div>
                  <div className="host-contact">
                    <Mail size={14} className="mail-icon" />
                    <a href={`mailto:${host.email}`} className="host-email-link">
                      {host.email}
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <div className="host-signature">
                <div className="host-name">{invitation?.huntLeaderName || 'Jörgen Lannerstedt'}</div>
                <div className="host-contact">
                  <Mail size={14} className="mail-icon" />
                  <a href={`mailto:${invitation?.huntLeaderEmail || 'lannerstedt@me.com'}`} className="host-email-link">
                    {invitation?.huntLeaderEmail || 'lannerstedt@me.com'}
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer and decorative birds */}
        <div className="footer-section">
          <div className="huntcenter-logo">
            <img src={huntcenterLogo} alt="Huntcenter" />
          </div>
          <div className="footer-text">
            Inbjudan skapad i Huntcenter. Registrera dig gärna innan jakten på <a href="https://www.huntcenter.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntcenter.se</a>
          </div>
        </div>
        
        <div className="decorative-birds">
          <img src={birdsImage} alt="Decorative birds" />
        </div>
      </div>
    );
  }

  // Render Save the Date view (default view)
  return (
    <div className="save-the-date-container">
      {/* Background */}
      <div className="background-layer"></div>
      
      {/* Header image */}
      <img 
        src={(property as any)?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
        className="header-image" 
        alt="Hunting property"
      />
      
      {/* Save the Date badge */}
      <div className="save-the-date-badge">
        <span className="save-the-date-text">SAVE THE DATE</span>
      </div>
      
      {/* Main date */}
      <div className="main-date">
        {formatDate(invitation?.huntDate || '', invitation?.huntEndDate || '') || '29-30 augusti 2025'}
      </div>
      
      {/* Hunt title */}
      <div className="hunt-title">
        {invitation.title || 'Klövviltsjakt på Bergvik'}
      </div>
      
      {/* Hunt location */}
      {property && (
        <div className="hunt-location">
          <div className="location-label">Jaktmark:</div>
          <div className="location-property">{property.name}</div>
          <div className="location-address">{property.address || ''}</div>
        </div>
      )}
      
      {/* Host name */}
      <div className="host-name">
        {invitation?.huntLeaderName || 'Jörgen Lannerstedt'}
      </div>
      
      {/* Description */}
      <div className="hunt-description">
        {invitation.description || `Vi hoppas att få se dig på som gäst på klövviltsjakt på Bergviks gård. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.

Varmt välkommen!`}
      </div>
      
      {/* Action buttons */}
      <div className="action-buttons">
        <Button 
          className="action-button save-to-calendar-btn"
          onClick={handleSaveTheDate}
        >
          <Calendar size={16} />
          Spara datum
        </Button>
        <Button 
          className="action-button view-full-invitation-btn"
          onClick={() => window.open(`${window.location.pathname}?view=full${token ? `&token=${token}` : ''}${recipientId ? `&recipient=${recipientId}` : ''}`, '_blank')}
        >
          <Mail size={16} />
          Läs hela inbjudan
        </Button>
      </div>
      
      {/* Host signatures */}
      <div className="host-section-bottom">
        <div className="host-greeting">
          Med vänliga hälsningar,
        </div>
        
        <div className="host-signatures">
          {invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0 ? (
            invitation.huntHosts
              .filter((host: any) => host.firstName && host.lastName && host.email)
              .map((host: any, index: number) => (
                <div key={index} className="host-signature">
                  <Mail className="mail-icon" size={16} />
                  <a href={`mailto:${host.email}`} className="host-email-link">
                    {host.firstName} {host.lastName}
                  </a>
                </div>
              ))
          ) : invitation?.huntLeaderEmail && invitation?.huntLeaderName ? (
            <div className="host-signature">
              <Mail className="mail-icon" size={16} />
              <a href={`mailto:${invitation.huntLeaderEmail}`} className="host-email-link">
                {invitation.huntLeaderName}
              </a>
            </div>
          ) : (
            <div className="host-signature" style={{ textAlign: 'center', fontSize: '14px', color: 'rgba(0, 0, 0, 0.6)' }}>
              <Mail className="mail-icon" size={16} />
              <span className="host-email-link">Konfigurera jaktvärdar i inbjudan</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Footer section */}
      <div className="footer-section">
        <div className="huntcenter-logo">
          <img src={huntcenterLogo} alt="Huntcenter" />
        </div>
        <div className="footer-text">
          Inbjudan skapad i Huntcenter. Registrera dig gärna innan jakten på <a href="https://www.huntcenter.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntcenter.se</a>
        </div>
      </div>
      
      {/* Decorative birds */}
      <div className="decorative-birds">
        <img src={birdsImage} alt="Birds" />
      </div>
    </div>
  );
}