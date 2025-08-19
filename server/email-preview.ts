export function generateEmailPreview(
  guestName: string,
  propertyName: string,
  qrCodeUrl: string,
  huntStartDate: string,
  huntEndDate: string
): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f5f5f5; }
    .email-container { background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; }
    .content { padding: 30px; }
    .qr-section { background-color: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; border: 2px dashed #007bff; }
    .button { background-color: #ff7800; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; }
    .info-box { background-color: white; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #007bff; }
    .warning-box { background-color: #fff3cd; padding: 15px; border-radius: 6px; border-left: 4px solid #ffc107; margin: 15px 0; }
    .footer { color: #666; font-size: 14px; margin-top: 20px; text-align: center; }
    .url-box { background: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace; word-break: break-all; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1>🦌 Välkommen till Huntcenter</h1>
      <h2>Inbjudan till Jaktmark</h2>
    </div>
    
    <div class="content">
      <h3>Hej ${guestName}!</h3>
      
      <p>Du har blivit inbjuden som gästjägare till <strong>${propertyName}</strong>.</p>
      
      <div class="qr-section">
        <h3>🔗 Din tillgångslänk:</h3>
        <p>Använd denna länk för att få tillgång till jaktmarken:</p>
        <a href="${qrCodeUrl}" class="button">Öppna Jaktmark Tillgång</a>
        <div class="url-box">
          ${qrCodeUrl}
        </div>
        <p style="font-size: 12px; color: #666; margin-top: 15px;">
          Spara denna länk i din telefon för enkel åtkomst
        </p>
      </div>
      
      <div class="info-box">
        <h4>📅 Jaktperiod:</h4>
        <p><strong>Från:</strong> ${new Date(huntStartDate).toLocaleDateString('sv-SE')}</p>
        <p><strong>Till:</strong> ${new Date(huntEndDate).toLocaleDateString('sv-SE')}</p>
      </div>
      
      <div class="warning-box">
        <h4>⚠️ Viktigt att komma ihåg:</h4>
        <ul>
          <li>Länken är endast giltig under jaktperioden</li>
          <li>Spara länken i din telefon för enkel åtkomst</li>
          <li>Följ alltid säkerhetsregler och lokala jaktriktlinjer</li>
          <li>Kontakta markägaren vid frågor</li>
        </ul>
      </div>
      
      <div class="footer">
        <p>Lycka till med jakten!</p>
        <p><small>Detta meddelande skickades från Huntcenter - ditt digitala jaktverktyg</small></p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

export function generateEmailSubject(propertyName: string): string {
  return `🦌 Inbjudan till jaktmark: ${propertyName}`;
}