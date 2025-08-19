import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";

export default function HostedHuntInvitationMinimal() {
  const { huntId } = useParams<{ huntId: string }>();
  
  // Parse URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const view = urlParams.get('view');
  
  // Fetch hunt invitation data
  const { data: invitation, isLoading, error } = useQuery<any>({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });

  if (isLoading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Laddar inbjudan...</div>;
  }

  if (error || !invitation) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'red' }}>Fel vid laddning av inbjudan</div>;
  }

  const isFullView = view === 'full';

  if (isFullView) {
    return (
      <div className="save-the-date-container">
        <div className="background-layer"></div>
        
        <img 
          src="/save-the-date-images/img_0701-1-3.png"
          className="header-image" 
          alt="Hunting property"
        />
        
        <div className="save-the-date-badge">
          <span className="save-the-date-text">INBJUDAN TILL JAKT</span>
        </div>
        
        <div className="main-date">
          29-30 augusti 2025
        </div>
        
        <div className="hunt-title">
          {invitation.title || 'Klövviltsjakt på Bergvik'}
        </div>
        
        <div className="hunt-description">
          {invitation.description || 'Vi hoppas att få se dig på som gäst på klövviltsjakt.'}
        </div>

        {/* Hunt schedule section - positioned at 520px */}
        <div style={{
          position: 'absolute',
          top: '520px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 80px)',
          maxWidth: '600px',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          zIndex: 2
        }}>
          <h3 style={{ fontFamily: 'Georgia, serif', marginBottom: '15px' }}>JAKTENS PROGRAM</h3>
          <div>Fredagen 29 augusti, 18:00 - Hemma hos Marie</div>
          <div>Lördagen 30 augusti, 07:00 - Stallen</div>
        </div>

        {/* RSVP section - positioned at 650px */}
        <div style={{
          position: 'absolute',
          top: '650px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 80px)',
          maxWidth: '600px',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          zIndex: 2
        }}>
          <h3 style={{ fontFamily: 'Georgia, serif', marginBottom: '15px' }}>DITT SVAR</h3>
          <button style={{
            backgroundColor: '#f97316',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            margin: '0 10px',
            cursor: 'pointer'
          }}>
            Ja, deltar gärna
          </button>
          <button style={{
            backgroundColor: '#f97316',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            margin: '0 10px',
            cursor: 'pointer'
          }}>
            Nej, kan tyvärr inte
          </button>
        </div>
      </div>
    );
  }

  // Save the Date view
  return (
    <div className="save-the-date-container">
      <div className="background-layer"></div>
      
      <img 
        src="/save-the-date-images/img_0701-1-3.png"
        className="header-image" 
        alt="Hunting property"
      />
      
      <div className="save-the-date-badge">
        <span className="save-the-date-text">SAVE THE DATE</span>
      </div>
      
      <div className="main-date">
        29-30 augusti 2025
      </div>
      
      <div className="hunt-title">
        {invitation.title || 'Klövviltsjakt på Bergvik'}
      </div>
      
      <div className="hunt-description">
        {invitation.description || 'Vi hoppas att få se dig på som gäst på klövviltsjakt.'}
      </div>
    </div>
  );
}