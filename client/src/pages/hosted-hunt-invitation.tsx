import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail } from "lucide-react";
import birdsImage from "@assets/Figma/ Web Save date/images/bigbird.jpg";
import huntbaseLogo from "@assets/Figma/Huntbase_liggande.svg";
import type { HuntInvitation, HuntInvitationRecipient } from "@shared/schema";

export default function HostedHuntInvitation() {
  const { huntId } = useParams<{ huntId: string }>();
  const [location] = useLocation();
  const token = new URLSearchParams(location.split('?')[1] || '').get('token');
  const recipientId = new URLSearchParams(location.split('?')[1] || '').get('recipient');
  
  console.log('🔍 HostedHuntInvitation component rendering');
  console.log('🔍 Hunt ID:', huntId);
  console.log('🔍 Location:', location);
  
  const [rsvpStatus, setRsvpStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');

  // Fetch hunt invitation data
  const { data: invitation, isLoading, error } = useQuery<HuntInvitation>({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });
  
  console.log('🔍 Query state - isLoading:', isLoading, 'error:', error, 'invitation:', invitation);

  // Debug removed - data loading working

  // Fetch participants data
  const { data: participants = [] } = useQuery<HuntInvitationRecipient[]>({
    queryKey: [`/api/hunt-invitations/${huntId}/participants`],
    enabled: !!huntId
  });

  // Fetch property data for header image
  const { data: property } = useQuery({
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
        // Refetch participants to update the list
        window.location.reload();
      } else {
        console.error('RSVP failed:', data);
      }
    } catch (error) {
      console.error('RSVP error:', error);
    }
  };

  if (isLoading) {
    console.log('🔍 Showing loading state');
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Laddar...</div>
      </div>
    );
  }

  if (!invitation) {
    console.log('🔍 No invitation found, showing error state');
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Jakten kunde inte hittas</div>
      </div>
    );
  }

  // Format date to Swedish format with robust handling
  const formatDate = (dateValue: any) => {
    // Date formatting working correctly
    
    if (!dateValue) return "Datum ej angivet";
    
    let date: Date;
    
    // Handle different date formats
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      date = new Date(dateValue);
    } else if (typeof dateValue === 'object' && dateValue !== null) {
      // Handle potential date-like objects
      if (dateValue.getTime && typeof dateValue.getTime === 'function') {
        date = dateValue;
      } else {
        return "Datum ej angivet";
      }
    } else {
      return "Datum ej angivet";
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      // Invalid date handled with fallback
      return "Datum ej angivet";
    }
    
    const months = [
      "januari", "februari", "mars", "april", "maj", "juni",
      "juli", "augusti", "september", "oktober", "november", "december"
    ];
    
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${day} ${month} ${year}`;
  };

  // Format date for calendar (YYYYMMDD format)
  const formatDateForCalendar = (dateValue: any) => {
    if (!dateValue) return '';
    
    let date: Date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      date = new Date(dateValue);
    } else {
      return '';
    }
    
    if (isNaN(date.getTime())) return '';
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}${month}${day}`;
  };

  // Get recipient name from URL or participants
  const currentParticipant = participants.find((p) => p.id === parseInt(recipientId || ''));
  const recipientName = currentParticipant?.recipientName || "Gäst";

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
      
      {/* SAVE THE DATE text positioned below image */}
      <div className="save-the-date-badge">
        <span className="save-the-date-text">SAVE THE DATE</span>
      </div>
      
      {/* Main date */}
      <div className="main-date">
        {formatDate(invitation?.huntDate)}
      </div>
      
      {/* Debug removed - page working correctly */}
      
      {/* Hunt title */}
      <div className="hunt-title">
        {invitation.title || 'Klövviltsjakt på Bergvik'}
      </div>
      
      {/* Host name */}
      <div className="host-name">
        {invitation.huntLeaderName || 'Jörgen Lannerstedt'}
      </div>
      
      {/* Divider line under host name */}
      <div className="host-divider"></div>
      
      {/* Description */}
      <div className="hunt-description">
        {invitation.description || `Vi hoppas att få se dig på som gäst på klövviltsjakt på Bergviks gård. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.

Varmt välkommen!`}
      </div>

      {/* Show all participants for Save the Date */}
      {(() => {
        console.log('🔍 Debug participants section:');
        console.log('🔍 invitation.showParticipantsToAll:', invitation.showParticipantsToAll);
        console.log('🔍 participants array:', participants);
        console.log('🔍 participants length:', participants.length);
        return null;
      })()}
      
      {invitation.showParticipantsToAll && (
        <div className="participants-section" style={{backgroundColor: 'lightblue', padding: '20px', margin: '20px 0', border: '2px solid red'}}>
          <div className="participants-title" style={{fontSize: '18px', fontWeight: 'bold', color: 'black'}}>Inbjudna deltagare:</div>
          <div className="participants-list">
            {participants.length === 0 ? (
              <div style={{color: 'red', fontSize: '16px'}}>No participants found</div>
            ) : (
              participants.map((participant, index: number) => (
                <div key={index} className="participant-name" style={{color: 'black', fontSize: '14px', margin: '5px 0'}}>
                  {participant.recipientName || `${participant.recipientFirstName || ''} ${participant.recipientLastName || ''}`.trim() || participant.recipientEmail}
                </div>
              ))
            )}
          </div>
        </div>
      )}
      
      {/* Action buttons */}
      <div className="action-buttons">
        <button 
          className="action-button save-date-btn"
          onClick={() => window.open('https://calendar.google.com/calendar/u/0/r/eventedit?text=' + encodeURIComponent(invitation.title || 'Klövviltsjakt') + '&dates=' + encodeURIComponent(formatDateForCalendar(invitation.huntDate)) + '/' + encodeURIComponent(formatDateForCalendar(invitation.huntEndDate)), '_blank')}
        >
          Save the date
        </button>
        <button 
          className="action-button property-btn"
          onClick={() => window.open(`/jaktmark/${invitation.propertyId}`, '_blank')}
        >
          Se jaktmarken
        </button>
      </div>
      
      {/* Host section - closer to buttons */}
      <div className="host-section">
        <div className="message-sent-by">
          Meddelande skickat av:
        </div>
        
        {/* Host signatures with mail icons and links */}
        <div className="host-signatures">
          <div className="host-signature">
            <Mail className="mail-icon" size={16} />
            <a href="mailto:fredrik.wallenberg@example.com" className="host-email-link">
              Fredrik Wallenberg
            </a>
          </div>
          <div className="host-signature">
            <Mail className="mail-icon" size={16} />
            <a href="mailto:marie.wallenberg@example.com" className="host-email-link">
              Marie Wallenberg Olsson
            </a>
          </div>
        </div>
      </div>
      
      {/* Footer section - logo and text at bottom */}
      <div className="footer-section">
        {/* Huntbase logo */}
        <div className="huntbase-logo">
          <img src={huntbaseLogo} alt="Huntbase" />
        </div>
        
        <div className="footer-text">
          Inbjudan skapad i Huntbase. Registrera dig gärna innan jakten på <a href="https://www.huntbase.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntbase.se</a>
        </div>
      </div>
      
      {/* Decorative birds */}
      <div className="decorative-birds">
        <img src={birdsImage} alt="Birds" />
      </div>
    </div>
  );
}