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
  const { data: invitation, isLoading, error } = useQuery({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });

  console.log('🔍 Frontend: huntId =', huntId);
  console.log('🔍 Frontend: invitation =', invitation);
  console.log('🔍 Frontend: isLoading =', isLoading);
  console.log('🔍 Frontend: error =', error);

  // Fetch participants data
  const { data: participants = [] } = useQuery({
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

  // Format date to Swedish format with robust handling
  const formatDate = (dateValue: any) => {
    console.log('🔍 Formatting date:', dateValue, 'Type:', typeof dateValue);
    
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
      console.log('🔍 Invalid date detected, returning fallback');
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

  // Get recipient name from URL or participants
  const currentParticipant = participants.find((p: any) => p.id === parseInt(recipientId || ''));
  const recipientName = currentParticipant?.recipientName || "Gäst";

  return (
    <div className="save-the-date-container">
      {/* Background */}
      <div className="background-layer"></div>
      
      {/* Header image */}
      <img 
        src={property?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
        className="header-image" 
        alt="Hunting property"
      />
      
      {/* SAVE THE DATE text only (no button) */}
      <div className="save-the-date-badge">
        <span className="save-the-date-text">SAVE THE DATE</span>
      </div>
      
      {/* Main date */}
      <div className="main-date">
        {invitation?.huntDate ? formatDate(invitation.huntDate) : "8 augusti 2025"}
      </div>
      
      {/* Debug info for troubleshooting */}
      {invitation && process.env.NODE_ENV === 'development' && (
        <div style={{position: 'absolute', top: '10px', left: '10px', background: 'yellow', padding: '5px', fontSize: '12px', zIndex: 9999}}>
          Debug: huntDate = {JSON.stringify(invitation?.huntDate)}<br/>
          propertyId = {invitation?.propertyId}<br/>
          property = {JSON.stringify(property)}<br/>
          title = {invitation?.title}
        </div>
      )}
      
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
      </div>
      
      {/* Decorative birds */}
      <div className="decorative-birds">
        <img src="/save-the-date-images/image-1-40.png" alt="Birds" />
      </div>
    </div>
  );
}