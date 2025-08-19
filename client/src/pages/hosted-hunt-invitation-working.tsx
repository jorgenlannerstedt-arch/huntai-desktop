import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, Calendar, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HuntInvitation, HuntInvitationRecipient } from "@shared/schema";

// Remove problematic asset imports for now
const birdsImage = "/save-the-date-images/bigbird.jpg";
const huntcenterLogo = "/save-the-date-images/huntcenter-logo.svg";

export default function HostedHuntInvitationWorking() {
  const { huntId } = useParams<{ huntId: string }>();
  
  // Parse URL parameters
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
      } else {
        const data = await res.json();
        alert(data.error || 'Fel vid svar på inbjudan');
      }
    } catch (error) {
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

  // Handle Save the Date button click to download .ics file
  const handleSaveTheDate = () => {
    if (!invitation) return;
    
    const startDate = formatDateForCalendar(invitation.huntDate || '');
    const endDate = invitation.huntEndDate ? formatDateForCalendar(invitation.huntEndDate) : startDate;
    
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

  if (error || !invitation) {
    return <div className="flex justify-center items-center min-h-screen text-red-500">Fel vid laddning av inbjudan</div>;
  }

  // Full invitation view - extending save-the-date with additional sections
  const isFullView = view === 'full';
  
  if (isFullView) {
    return (
      <div className="save-the-date-container" style={{ minHeight: '2000px' }}>
        {/* Background */}
        <div className="background-layer"></div>
        
        {/* Header image */}
        <img 
          src={(property as any)?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
          className="header-image" 
          alt="Hunting property"
        />
        
        {/* Badge changed to "INBJUDAN TILL JAKT" for full view */}
        <div className="save-the-date-badge">
          <span className="save-the-date-text">INBJUDAN TILL JAKT</span>
        </div>
        
        {/* Main date - same positioning as save-the-date */}
        <div className="main-date">
          {formatDate(invitation?.huntDate || '', invitation?.huntEndDate || '') || '29-30 augusti 2025'}
        </div>
        
        {/* Hunt title - same positioning */}
        <div className="hunt-title">
          {invitation.title || 'Klövviltsjakt på Bergvik'}
        </div>
        
        {/* Hunt location - same positioning */}
        {property && (
          <div className="hunt-location">
            <div className="location-label">Jaktmark:</div>
            <div className="location-property">{property.name}</div>
            <div className="location-address">{property.address || ''}</div>
          </div>
        )}
        
        {/* Description - same positioning */}
        <div className="hunt-description">
          {invitation.description || `Vi hoppas att få se dig på som gäst på klövviltsjakt på Bergviks gård. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.

Varmt välkommen!`}
        </div>

        {/* ADDITIONAL SECTIONS FOR FULL INVITATION - positioned after existing content */}
        
        {/* Hunt Schedule at 520px */}
        <div className="full-invitation-section" style={{
          position: 'absolute',
          top: '520px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 80px)',
          maxWidth: '600px',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          padding: '25px',
          zIndex: 2
        }}>
          <h3 className="section-title">JAKTENS PROGRAM</h3>
          <div>
            {invitation?.huntDayConfigs && Array.isArray(invitation.huntDayConfigs) ? 
              invitation.huntDayConfigs.map((dayConfig: any, index: number) => (
                <div key={index} style={{
                  marginBottom: '15px',
                  padding: '15px',
                  background: 'rgba(248, 250, 252, 0.9)',
                  borderRadius: '8px',
                  border: '1px solid rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{
                    fontFamily: 'Georgia, serif',
                    fontWeight: 'bold',
                    fontSize: '16px',
                    color: 'rgba(0, 0, 0, 0.9)',
                    marginBottom: '8px'
                  }}>
                    {new Date(dayConfig.date).toLocaleDateString('sv-SE', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long'
                    }).replace(/^\w/, (c: string) => c.toUpperCase())}
                  </div>
                  <div style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: '14px',
                    color: 'rgba(0, 0, 0, 0.8)',
                    lineHeight: '1.4'
                  }}>
                    <strong>{dayConfig.time}</strong> - {dayConfig.meetingPoint}
                    {dayConfig.googleMapsAddress && (
                      <div style={{ marginTop: '5px', fontSize: '13px', color: 'rgba(0, 0, 0, 0.6)', marginLeft: '10px' }}>
                        {dayConfig.googleMapsAddress}
                      </div>
                    )}
                    {dayConfig.drivingInstructions && (
                      <div style={{ marginTop: '5px', fontSize: '13px', color: 'rgba(0, 0, 0, 0.6)', marginLeft: '10px' }}>
                        {dayConfig.drivingInstructions}
                      </div>
                    )}
                  </div>
                </div>
              )) : null
            }
          </div>
        </div>

        {/* Animals section at 720px */}
        {invitation?.allowedAnimals && (
          <div className="full-invitation-section" style={{
            position: 'absolute',
            top: '720px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 80px)',
            maxWidth: '600px',
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
            padding: '25px',
            zIndex: 2
          }}>
            <h3 className="section-title">VI JAGAR</h3>
            <div style={{
              fontFamily: 'Georgia, serif',
              fontSize: '14px',
              color: 'rgba(0, 0, 0, 0.8)',
              lineHeight: '1.5'
            }}>
              {invitation.allowedAnimals}
            </div>
          </div>
        )}

        {/* Radio section at 820px */}
        {invitation?.radioFrequency && (
          <div className="full-invitation-section" style={{
            position: 'absolute',
            top: '820px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 80px)',
            maxWidth: '600px',
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
            padding: '25px',
            zIndex: 2
          }}>
            <h3 className="section-title">RADIO</h3>
            <div style={{
              fontFamily: 'Georgia, serif',
              fontSize: '14px',
              color: 'rgba(0, 0, 0, 0.8)',
              lineHeight: '1.5'
            }}>
              Frekvens: {invitation.radioFrequency}
            </div>
          </div>
        )}

        {/* Safety section at 920px */}
        {invitation?.securityDetails && (
          <div className="full-invitation-section" style={{
            position: 'absolute',
            top: '920px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 80px)',
            maxWidth: '600px',
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
            padding: '25px',
            zIndex: 2
          }}>
            <h3 className="section-title">SÄKERHET OCH REGLER</h3>
            <div style={{
              fontFamily: 'Georgia, serif',
              fontSize: '13px',
              color: 'rgba(0, 0, 0, 0.8)',
              lineHeight: '1.4',
              whiteSpace: 'pre-line'
            }}>
              {invitation.securityDetails}
            </div>
          </div>
        )}

        {/* Additional notes at 1220px */}
        {invitation?.additionalNotes && (
          <div className="full-invitation-section" style={{
            position: 'absolute',
            top: '1220px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 80px)',
            maxWidth: '600px',
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
            padding: '25px',
            zIndex: 2
          }}>
            <h3 className="section-title">YTTERLIGARE INFORMATION</h3>
            <div style={{
              fontFamily: 'Georgia, serif',
              fontSize: '14px',
              color: 'rgba(0, 0, 0, 0.8)',
              lineHeight: '1.5'
            }}>
              {invitation.additionalNotes}
            </div>
          </div>
        )}

        {/* RSVP section at 1320px */}
        <div className="full-invitation-section" style={{
          position: 'absolute',
          top: '1320px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 80px)',
          maxWidth: '600px',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          padding: '30px',
          zIndex: 2
        }}>
          <div style={{ width: '100%', height: '1px', backgroundColor: 'rgba(0, 0, 0, 0.1)', marginBottom: '20px' }}></div>
          <h3 className="section-title">DITT SVAR</h3>
          
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            {rsvpStatus === 'pending' && (
              <>
                <button 
                  onClick={() => handleRSVP('accepted')}
                  style={{
                    backgroundColor: '#f97316',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    fontFamily: 'Georgia, serif',
                    fontSize: '14px',
                    margin: '0 10px',
                    cursor: 'pointer'
                  }}
                >
                  Ja, deltar gärna
                </button>
                <button 
                  onClick={() => handleRSVP('declined')}
                  style={{
                    backgroundColor: '#f97316',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    fontFamily: 'Georgia, serif',
                    fontSize: '14px',
                    margin: '0 10px',
                    cursor: 'pointer'
                  }}
                >
                  Nej, kan tyvärr inte
                </button>
              </>
            )}
            {rsvpStatus !== 'pending' && (
              <div style={{ fontFamily: 'Georgia, serif', fontSize: '16px' }}>
                {rsvpStatus === 'accepted' ? 'Du har tackat ja till inbjudan' : 'Du har tackat nej till inbjudan'}
              </div>
            )}
          </div>

          <textarea 
            placeholder="Lämna gärna en kommentar..."
            rows={3}
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid rgba(0, 0, 0, 0.2)',
              borderRadius: '8px',
              fontFamily: 'Georgia, serif',
              fontSize: '14px',
              marginTop: '15px',
              resize: 'vertical'
            }}
          />

          {/* Attendees list */}
          {participants && participants.filter((p: any) => p.status === 'accepted').length > 0 && (
            <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid rgba(0, 0, 0, 0.1)' }}>
              <h4 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 'bold', marginBottom: '15px', textAlign: 'center' }}>
                Deltagare som tackat ja
              </h4>
              <div>
                {participants
                  .filter((p: any) => p.status === 'accepted')
                  .map((participant: any, index: number) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', fontFamily: 'Georgia, serif', fontSize: '14px' }}>
                      <Check size={16} style={{ color: '#22c55e', marginRight: '8px' }} />
                      {participant.recipientName || participant.recipientEmail}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Host signatures at 1620px - extending the same pattern */}
        <div className="host-section-bottom" style={{
          position: 'absolute',
          top: '1620px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 80px)',
          maxWidth: '600px',
          textAlign: 'center',
          zIndex: 2
        }}>
          <div className="host-greeting" style={{
            fontFamily: 'Georgia, serif',
            fontSize: '16px',
            color: 'rgba(0, 0, 0, 1)',
            marginBottom: '15px'
          }}>
            Med vänliga hälsningar,
          </div>
          
          <div className="host-signatures">
            {invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0 ? (
              invitation.huntHosts
                .filter((host: any) => host.firstName && host.lastName && host.email)
                .map((host: any, index: number) => (
                  <div key={index} className="host-signature" style={{ marginBottom: '10px' }}>
                    <div style={{ fontFamily: 'Georgia, serif', fontWeight: '700', fontSize: '16px', marginBottom: '5px' }}>
                      {host.firstName} {host.lastName}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', fontSize: '14px' }}>
                      <Mail size={14} />
                      <a href={`mailto:${host.email}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {host.email}
                      </a>
                    </div>
                  </div>
                ))
            ) : invitation?.huntLeaderEmail && invitation?.huntLeaderName ? (
              <div className="host-signature">
                <div style={{ fontFamily: 'Georgia, serif', fontWeight: '700', fontSize: '16px', marginBottom: '5px' }}>
                  {invitation.huntLeaderName}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', fontSize: '14px' }}>
                  <Mail size={14} />
                  <a href={`mailto:${invitation.huntLeaderEmail}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {invitation.huntLeaderEmail}
                  </a>
                </div>
              </div>
            ) : null}
          </div>
        </div>
        
        {/* Footer and decorative birds at the bottom */}
        <div className="footer-section" style={{
          position: 'absolute',
          top: '1750px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          textAlign: 'center',
          zIndex: 2
        }}>
          <div className="huntcenter-logo">
            <img src={huntcenterLogo} alt="Huntcenter" />
          </div>
          <div className="footer-text">
            Inbjudan skapad i Huntcenter. Registrera dig gärna innan jakten på <a href="https://www.huntcenter.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntcenter.se</a>
          </div>
        </div>
        
        <div className="decorative-birds" style={{
          position: 'absolute',
          top: '1850px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1
        }}>
          <img src={birdsImage} alt="Decorative birds" />
        </div>
      </div>
    );
  }

  // Save the Date view - exactly the same as working version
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