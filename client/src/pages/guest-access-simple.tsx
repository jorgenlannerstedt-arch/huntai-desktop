import { useRoute } from 'wouter';
import { useState, useEffect } from 'react';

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
  const [invitation, setInvitation] = useState<GuestInvitation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!qrCode) return;

    fetch(`/api/guest-access/${qrCode}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          setError(data.error);
        } else {
          setInvitation(data);
        }
      })
      .catch(err => {
        setError('Fel vid hämtning av inbjudan');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [qrCode]);

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%',
          textAlign: 'center'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            border: '2px solid #10b981',
            borderTop: '2px solid transparent',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }}></div>
          <p style={{ color: '#6b7280' }}>Laddar inbjudan...</p>
        </div>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #fef2f2 0%, #fecaca 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%',
          textAlign: 'center',
          border: '1px solid #fca5a5'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>❌</div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#dc2626', marginBottom: '1rem' }}>
            Inbjudan hittades inte
          </h1>
          <p style={{ color: '#6b7280', marginBottom: '1rem' }}>
            Denna QR-kod är ogiltig eller har gått ut.
          </p>
          <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
            Kontakta markägaren för en ny inbjudan.
          </p>
        </div>
      </div>
    );
  }

  const isActive = invitation.isActive;
  const startDate = new Date(invitation.huntStartDate);
  const endDate = new Date(invitation.huntEndDate);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
      padding: '1rem'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem', paddingTop: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#111827', marginBottom: '0.5rem' }}>
            🦌 Huntbook
          </h1>
          <p style={{ color: '#6b7280' }}>Gästjägare tillgång</p>
        </div>

        {/* Main Card */}
        <div style={{
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          marginBottom: '1.5rem',
          overflow: 'hidden'
        }}>
          <div style={{
            textAlign: 'center',
            padding: '1.5rem',
            background: isActive 
              ? 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)'
              : 'linear-gradient(135deg, #dc2626 0%, #ea580c 100%)',
            color: 'white'
          }}>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              margin: 0
            }}>
              <span style={{ fontSize: '2rem' }}>{isActive ? '✅' : '❌'}</span>
              {isActive ? 'Välkommen!' : 'Inbjudan inaktiv'}
            </h2>
          </div>
          
          <div style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Guest Info */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '1rem',
                background: '#f9fafb',
                borderRadius: '8px'
              }}>
                <span style={{ fontSize: '1.5rem' }}>👤</span>
                <div>
                  <p style={{ fontWeight: 'bold', color: '#111827', margin: 0 }}>
                    {invitation.guestName}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
                    Gästjägare
                  </p>
                </div>
              </div>

              {/* Property Info */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '1rem',
                background: '#f9fafb',
                borderRadius: '8px'
              }}>
                <span style={{ fontSize: '1.5rem' }}>📍</span>
                <div>
                  <p style={{ fontWeight: 'bold', color: '#111827', margin: 0 }}>
                    {invitation.propertyName}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
                    Jaktmark
                  </p>
                </div>
              </div>

              {/* Date Range */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '1rem',
                background: '#f9fafb',
                borderRadius: '8px'
              }}>
                <span style={{ fontSize: '1.5rem' }}>📅</span>
                <div>
                  <p style={{ fontWeight: 'bold', color: '#111827', margin: 0 }}>
                    Jaktperiod
                  </p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
                    {startDate.toLocaleDateString('sv-SE')} - {endDate.toLocaleDateString('sv-SE')}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '1rem',
                background: '#f9fafb',
                borderRadius: '8px'
              }}>
                <span style={{ fontSize: '1.5rem' }}>⏰</span>
                <div>
                  <p style={{ fontWeight: 'bold', color: '#111827', margin: 0 }}>
                    Status
                  </p>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: 'bold',
                    background: isActive ? '#dcfce7' : '#fecaca',
                    color: isActive ? '#166534' : '#dc2626'
                  }}>
                    {isActive ? 'Aktiv tillgång' : 'Inaktiv'}
                  </span>
                </div>
              </div>

              {/* Instructions */}
              {isActive && (
                <div style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '8px',
                  padding: '1rem'
                }}>
                  <h3 style={{ fontWeight: 'bold', color: '#166534', marginBottom: '0.5rem' }}>
                    Instruktioner:
                  </h3>
                  <ul style={{ fontSize: '0.875rem', color: '#15803d', margin: 0, paddingLeft: '1rem' }}>
                    <li>Du har nu tillgång till jaktmarken under den angivna perioden</li>
                    <li>Följ alltid säkerhetsregler och lokala jaktriktlinjer</li>
                    <li>Respektera naturen och andra jägare</li>
                    <li>Kontakta markägaren vid frågor</li>
                  </ul>
                </div>
              )}

              {!isActive && (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '1rem'
                }}>
                  <h3 style={{ fontWeight: 'bold', color: '#dc2626', marginBottom: '0.5rem' }}>
                    Denna inbjudan är inte längre aktiv
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#dc2626', margin: 0 }}>
                    Kontakta markägaren för en ny inbjudan eller kontrollera datumen.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.875rem' }}>
          <p style={{ margin: 0 }}>Powered by Huntbook - Digital jaktverktyg</p>
          <p style={{ margin: '0.25rem 0 0 0' }}>
            Genererad: {new Date().toLocaleString('sv-SE')}
          </p>
        </div>
      </div>
      
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}