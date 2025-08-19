import QRCode from 'qrcode';

interface GuestInvitation {
  guestName: string;
  propertyName: string;
  huntStartDate: string;
  huntEndDate: string;
  isActive: boolean;
  qrCode: string;
  assignedStands?: Array<{standName: string, description: string}>;
}

export async function generateGuestAccessPage(invitation: GuestInvitation, fullUrl: string): Promise<string> {
  const startDate = new Date(invitation.huntStartDate).toLocaleDateString('sv-SE');
  const endDate = new Date(invitation.huntEndDate).toLocaleDateString('sv-SE');
  
  // Generate QR code as data URL
  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await QRCode.toDataURL(fullUrl, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
  }
  
  return `
    <!DOCTYPE html>
    <html lang="sv">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Huntcenter - Gästjägare Tillgång</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          min-height: 100vh;
          padding: 1rem;
        }
        
        .container {
          max-width: 800px;
          margin: 0 auto;
        }
        
        .header {
          text-align: center;
          margin-bottom: 2rem;
          padding-top: 2rem;
        }
        
        .header h1 {
          font-size: 2rem;
          font-weight: bold;
          color: #111827;
          margin-bottom: 0.5rem;
        }
        
        .header p {
          color: #6b7280;
        }
        
        .card {
          background: white;
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          margin-bottom: 1.5rem;
          overflow: hidden;
        }
        
        .card-header {
          text-align: center;
          padding: 1.5rem;
          color: white;
          background: ${invitation.isActive 
            ? 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)'
            : 'linear-gradient(135deg, #dc2626 0%, #ea580c 100%)'};
        }
        
        .card-header h2 {
          font-size: 1.5rem;
          font-weight: bold;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          margin: 0;
        }
        
        .card-content {
          padding: 1.5rem;
        }
        
        .info-grid {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        
        .info-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem;
          background: #f9fafb;
          border-radius: 8px;
        }
        
        .info-icon {
          font-size: 1.5rem;
        }
        
        .info-content h3 {
          font-weight: bold;
          color: #111827;
          margin: 0;
        }
        
        .info-content p {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 0;
        }
        
        .status-badge {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          font-size: 0.875rem;
          font-weight: bold;
          background: ${invitation.isActive ? '#dcfce7' : '#fecaca'};
          color: ${invitation.isActive ? '#166534' : '#dc2626'};
        }
        
        .instructions {
          background: ${invitation.isActive ? '#f0fdf4' : '#fef2f2'};
          border: 1px solid ${invitation.isActive ? '#bbf7d0' : '#fecaca'};
          border-radius: 8px;
          padding: 1rem;
        }
        
        .instructions h3 {
          font-weight: bold;
          color: ${invitation.isActive ? '#166534' : '#dc2626'};
          margin-bottom: 0.5rem;
        }
        
        .instructions ul {
          font-size: 0.875rem;
          color: ${invitation.isActive ? '#15803d' : '#dc2626'};
          margin: 0;
          padding-left: 1rem;
        }
        
        .instructions p {
          font-size: 0.875rem;
          color: ${invitation.isActive ? '#15803d' : '#dc2626'};
          margin: 0;
        }
        
        .footer {
          text-align: center;
          color: #9ca3af;
          font-size: 0.875rem;
        }
        
        .footer p {
          margin: 0.25rem 0;
        }
        
        @media (max-width: 640px) {
          .header h1 {
            font-size: 1.5rem;
          }
          
          .card-header h2 {
            font-size: 1.25rem;
          }
          
          .container {
            padding: 0.5rem;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header -->
        <div class="header">
          <h1>🦌 Huntcenter</h1>
          <p>Gästjägare tillgång</p>
        </div>

        <!-- Main Card -->
        <div class="card">
          <div class="card-header">
            <h2>
              <span style="font-size: 2rem;">${invitation.isActive ? '✅' : '❌'}</span>
              ${invitation.isActive ? 'Välkommen!' : 'Inbjudan inaktiv'}
            </h2>
          </div>
          
          <div class="card-content">
            <div class="info-grid">
              <!-- Guest Info -->
              <div class="info-item">
                <span class="info-icon">👤</span>
                <div class="info-content">
                  <h3>${invitation.guestName}</h3>
                  <p>Gästjägare</p>
                </div>
              </div>

              <!-- Property Info -->
              <div class="info-item">
                <span class="info-icon">📍</span>
                <div class="info-content">
                  <h3>${invitation.propertyName}</h3>
                  <p>Jaktmark</p>
                </div>
              </div>

              <!-- Date Range -->
              <div class="info-item">
                <span class="info-icon">📅</span>
                <div class="info-content">
                  <h3>Jaktperiod</h3>
                  <p>${startDate} - ${endDate}</p>
                </div>
              </div>

              <!-- Status -->
              <div class="info-item">
                <span class="info-icon">⏰</span>
                <div class="info-content">
                  <h3>Status</h3>
                  <span class="status-badge">
                    ${invitation.isActive ? 'Aktiv tillgång' : 'Inaktiv'}
                  </span>
                </div>
              </div>

              <!-- QR Code -->
              ${qrCodeDataUrl ? `
              <div class="info-item" style="flex-direction: column; text-align: center;">
                <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                  <span class="info-icon">📱</span>
                  <div class="info-content">
                    <h3>QR-kod för tillgång</h3>
                    <p>Scanna koden för enkel åtkomst</p>
                  </div>
                </div>
                <div style="background: white; padding: 1rem; border-radius: 8px; border: 2px solid #e5e7eb; display: inline-block;">
                  <img src="${qrCodeDataUrl}" alt="QR-kod för gästtillgång" style="display: block; width: 200px; height: 200px;" />
                </div>
                <p style="font-size: 0.75rem; color: #6b7280; margin-top: 0.5rem;">
                  Spara denna sida eller ta en skärmbild av QR-koden
                </p>
              </div>
              ` : ''}

              <!-- Instructions -->
              <div class="instructions">
                ${invitation.isActive ? `
                  <h3>Instruktioner:</h3>
                  <ul>
                    <li>Du har nu tillgång till jaktmarken under den angivna perioden</li>
                    <li>Följ alltid säkerhetsregler och lokala jaktriktlinjer</li>
                    <li>Respektera naturen och andra jägare</li>
                    <li>Kontakta markägaren vid frågor</li>
                  </ul>
                ` : `
                  <h3>Denna inbjudan är inte längre aktiv</h3>
                  <p>Kontakta markägaren för en ny inbjudan eller kontrollera datumen.</p>
                `}
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="footer">
          <p>Powered by Huntcenter - Digital jaktverktyg</p>
          <p>Genererad: ${new Date().toLocaleString('sv-SE')}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function generateErrorPage(title: string, message: string): string {
  return `
    <!DOCTYPE html>
    <html lang="sv">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Huntcenter - ${title}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%);
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
        }
        
        .error-card {
          background: white;
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          padding: 2rem;
          max-width: 400px;
          width: 100%;
          text-align: center;
          border: 1px solid #fca5a5;
        }
        
        .error-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
        }
        
        .error-title {
          font-size: 1.25rem;
          font-weight: bold;
          color: #dc2626;
          margin-bottom: 1rem;
        }
        
        .error-message {
          color: #6b7280;
          margin-bottom: 1rem;
        }
        
        .error-submessage {
          font-size: 0.875rem;
          color: #9ca3af;
        }
      </style>
    </head>
    <body>
      <div class="error-card">
        <div class="error-icon">❌</div>
        <h1 class="error-title">${title}</h1>
        <p class="error-message">${message}</p>
        <p class="error-submessage">Kontakta markägaren för hjälp.</p>
      </div>
    </body>
    </html>
  `;
}