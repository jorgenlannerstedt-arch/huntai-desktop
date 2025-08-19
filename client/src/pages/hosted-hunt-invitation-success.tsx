import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";

export default function HostedHuntInvitationSuccess() {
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

        {/* Content sections using margin instead of absolute positioning */}
        <div style={{
          marginTop: '50px',
          width: '100%',
          maxWidth: '600px',
          margin: '50px auto 30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)',
            fontSize: '18px',
            fontWeight: 'bold'
          }}>
            JAKTENS PROGRAM
          </h3>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.5' }}>
            <div style={{ marginBottom: '15px', padding: '12px', background: 'rgba(248, 250, 252, 0.8)', borderRadius: '8px' }}>
              <strong>Fredag 29 augusti, 18:00</strong> - Hemma hos Marie<br/>
              <small style={{ color: 'rgba(0, 0, 0, 0.6)' }}>Hanstaviksvägen 10</small><br/>
              <small style={{ color: 'rgba(0, 0, 0, 0.6)' }}>Ta vänster vid grinden</small>
            </div>
            <div style={{ padding: '12px', background: 'rgba(248, 250, 252, 0.8)', borderRadius: '8px' }}>
              <strong>Lördag 30 augusti, 07:00</strong> - Stallen<br/>
              <small style={{ color: 'rgba(0, 0, 0, 0.6)' }}>Bergviksgårdsvägen 6</small><br/>
              <small style={{ color: 'rgba(0, 0, 0, 0.6)' }}>Parkera vid tennisbanan</small>
            </div>
          </div>
        </div>

        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)',
            fontSize: '18px',
            fontWeight: 'bold'
          }}>
            VI JAGAR
          </h3>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.5', textAlign: 'center' }}>
            {invitation?.allowedAnimals || 'Klövvilt (älg, rådjur, vildsvin)'}
          </div>
        </div>

        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)',
            fontSize: '18px',
            fontWeight: 'bold'
          }}>
            RADIO
          </h3>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.5', textAlign: 'center' }}>
            Frekvens: {invitation?.radioFrequency || 'Kanal 1'}
          </div>
        </div>

        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)',
            fontSize: '18px',
            fontWeight: 'bold'
          }}>
            SÄKERHET OCH REGLER
          </h3>
          <div style={{ 
            fontFamily: 'Georgia, serif', 
            fontSize: '13px', 
            lineHeight: '1.4',
            whiteSpace: 'pre-line'
          }}>
            {invitation?.securityDetails || 'Följ alla säkerhetsregler under jakten.\n\n• Använd reflexväst\n• Håll vapnet avladdat\n• Rapportera alla skott'}
          </div>
        </div>

        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '25px',
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '15px',
            textAlign: 'center',
            color: 'rgba(0, 0, 0, 0.9)',
            fontSize: '18px',
            fontWeight: 'bold'
          }}>
            YTTERLIGARE INFORMATION
          </h3>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.5', textAlign: 'center' }}>
            {invitation?.additionalNotes || 'Välkommen!'}
          </div>
        </div>

        <div style={{
          width: '100%',
          maxWidth: '600px',
          margin: '30px auto 50px auto',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          padding: '30px',
          position: 'relative',
          zIndex: 2,
          textAlign: 'center',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{ 
            fontFamily: 'Georgia, serif', 
            marginBottom: '20px',
            color: 'rgba(0, 0, 0, 0.9)',
            fontSize: '18px',
            fontWeight: 'bold'
          }}>
            DITT SVAR
          </h3>
          <button style={{
            backgroundColor: '#f97316',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            margin: '0 10px 15px 10px',
            cursor: 'pointer',
            fontFamily: 'Georgia, serif',
            fontSize: '14px'
          }}>
            Ja, deltar gärna
          </button>
          <button style={{
            backgroundColor: '#f97316',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            margin: '0 10px 15px 10px',
            cursor: 'pointer',
            fontFamily: 'Georgia, serif',
            fontSize: '14px'
          }}>
            Nej, kan tyvärr inte
          </button>
          <div style={{ marginTop: '15px' }}>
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
                resize: 'vertical'
              }}
            />
          </div>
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