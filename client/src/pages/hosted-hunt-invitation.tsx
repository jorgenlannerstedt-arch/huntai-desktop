import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail } from "lucide-react";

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

  // Fetch property data for header image
  const { data: property } = useQuery({
    queryKey: ['/api/properties', invitation?.propertyId],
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
      }
    } catch (error) {
      console.error('RSVP error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Laddar...</div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Jakten kunde inte hittas</div>
      </div>
    );
  }

  // Format date to Swedish format
  const formatDate = (dateString: string | Date) => {
    if (!dateString) return "Datum ej angivet";
    
    let date: Date;
    if (typeof dateString === 'string') {
      date = new Date(dateString);
    } else {
      date = dateString;
    }
    
    if (isNaN(date.getTime())) return "Datum ej angivet";
    
    const months = [
      "januari", "februari", "mars", "april", "maj", "juni",
      "juli", "augusti", "september", "oktober", "november", "december"
    ];
    
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${day} ${month} ${year}`;
  };

  // Get recipient name from URL or participants
  const currentParticipant = participants.find((p: any) => p.id === parseInt(recipientId || ''));
  const recipientName = currentParticipant?.recipientName || "Gäst";

  return (
    <div className="save-the-date-container">
      {/* Background */}
      <div className="background-layer"></div>
      
      {/* Header image */}
      <img 
        src={property?.backgroundImageUrl || "/save-the-date-images/img_0701-1-3.png"}
        className="header-image" 
        alt="Hunting property"
      />
      
      {/* SAVE THE DATE text only (no button) */}
      <div className="save-the-date-badge">
        <span className="save-the-date-text">SAVE THE DATE</span>
      </div>
      
      {/* Main date */}
      <div className="main-date">
        {formatDate(invitation.huntDate)}
      </div>
      
      {/* Hunt title */}
      <div className="hunt-title">
        {invitation.huntTitle || 'Klövviltsjakt på Bergvik'}
      </div>
      
      {/* Host name */}
      <div className="host-name">
        {invitation.huntHostFirstName && invitation.huntHostLastName 
          ? `${invitation.huntHostFirstName} ${invitation.huntHostLastName}`
          : 'Jörgen Lannerstedt'}
      </div>
      
      {/* Description */}
      <div className="hunt-description">
        {invitation.description || `Vi hoppas att få se dig på som gäst på klövviltsjakt på Bergviks gård. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.

Varmt välkommen!`}
      </div>
      
      {/* Action buttons */}
      <div className="action-buttons">
        <button 
          className="action-button save-date-btn"
          onClick={() => handleRSVP('accepted')}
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
      
      {/* Footer section */}
      <div className="footer-section">
        <div className="footer-divider-top"></div>
        
        {/* Huntbase logo */}
        <div className="huntbase-logo">
          <img src="/save-the-date-images/huntbase-logo.svg" alt="Huntbase" />
        </div>
        
        <div className="footer-text">
          Inbjudan skapad i Huntbase. Registrera dig gärna innan jakten på <a href="https://www.huntbase.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntbase.se</a>
        </div>
        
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
        
        <div className="footer-divider-bottom"></div>
      </div>
      
      {/* Decorative birds */}
      <div className="decorative-birds">
        <img src="/save-the-date-images/image-1-40.png" alt="Birds" />
      </div>
    </div>
  );
}