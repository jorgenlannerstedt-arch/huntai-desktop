import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";

export default function HostedHuntInvitationFinal() {
  const { huntId } = useParams<{ huntId: string }>();
  
  const urlParams = new URLSearchParams(window.location.search);
  const view = urlParams.get('view');
  
  const { data: invitation, isLoading, error } = useQuery<any>({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        fontFamily: 'Georgia, serif'
      }}>
        Laddar inbjudan...
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        color: 'red',
        fontFamily: 'Georgia, serif'
      }}>
        Fel vid laddning av inbjudan
      </div>
    );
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
        
        <div className="main-date">29-30 augusti 2025</div>
        
        <div className="hunt-title">
          {invitation.title || 'Klövviltsjakt på Bergvik'}
        </div>
        
        <div className="hunt-description">
          {invitation.description || 'Vi hoppas att få se dig på som gäst på klövviltsjakt.'}
        </div>

        {/* Hunt schedule - flowing content, not absolute positioned */}
        <div style={{
          marginTop: '50px',
          width: '100%',
          maxWidth: '600px',
          margin: '50px auto 30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)'
          }}>
            JAKTENS PROGRAM
          </h3>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.5' }}>
            <div style={{ marginBottom: '10px' }}>
              <strong>Fredag 29 augusti, 18:00</strong> - Hemma hos Marie<br/>
              <small>Hanstaviksvägen 10</small>
            </div>
            <div>
              <strong>Lördag 30 augusti, 07:00</strong> - Stallen<br/>
              <small>Bergviksgårdsvägen 6</small>
            </div>
          </div>
        </div>

        {/* Animals section */}
        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)'
          }}>
            VI JAGAR
          </h3>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.5' }}>
            {invitation?.allowedAnimals || 'Klövvilt (älg, rådjur, vildsvin)'}
          </div>
        </div>

        {/* Safety section */}
        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)'
          }}>
            SÄKERHET OCH REGLER
          </h3>
          <div style={{ 
            fontFamily: 'Georgia, serif', 
            fontSize: '13px', 
            lineHeight: '1.4',
            whiteSpace: 'pre-line'
          }}>
            {invitation?.securityDetails || 'Följ alla säkerhetsregler under jakten.'}
          </div>
        </div>

        {/* RSVP section */}
        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto 50px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '30px',
          position: 'relative',
          zIndex: 2,
          textAlign: 'center'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '20px',
            color: 'rgba(0, 0, 0, 0.9)'
          }}>
            DITT SVAR
          </h3>
          <button style={{
            backgroundColor: '#f97316',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            margin: '0 10px',
            cursor: 'pointer',
            fontFamily: 'Georgia, serif'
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
            cursor: 'pointer',
            fontFamily: 'Georgia, serif'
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
      
      <div className="main-date">29-30 augusti 2025</div>
      
      <div className="hunt-title">
        {invitation.title || 'Klövviltsjakt på Bergvik'}
      </div>
      
      <div className="hunt-description">
        {invitation.description || 'Vi hoppas att få se dig på som gäst på klövviltsjakt.'}
      </div>
    </div>
  );
}