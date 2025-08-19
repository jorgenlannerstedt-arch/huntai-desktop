import { emailProvider } from './email-providers';

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendGuestInvitationEmail(
  guestEmail: string,
  guestName: string,
  propertyName: string,
  qrCodeUrl: string,
  huntStartDate: string,
  huntEndDate: string,
  fromEmail: string = 'noreply@resend.dev'
): Promise<boolean> {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background-color: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
        .qr-section { background-color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
        .button { background-color: #ff7800; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; }
        .footer { color: #666; font-size: 14px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🦌 Välkommen till Huntcenter</h1>
        <h2>Inbjudan till Jaktmark</h2>
      </div>
      
      <div class="content">
        <h3>Hej ${guestName}!</h3>
        
        <p>Du har blivit inbjuden som gästjägare till <strong>${propertyName}</strong>.</p>
        
        <div class="qr-section">
          <h3>Din QR-kod för tillgång:</h3>
          <p>Scanna QR-koden nedan med din telefon för att få tillgång till jaktmarken:</p>
          <a href="${qrCodeUrl}" class="button">Öppna QR-kod tillgång</a>
          <p style="font-size: 12px; color: #666; margin-top: 15px;">
            Eller kopiera denna länk: <br>
            <code style="background: #eee; padding: 5px; border-radius: 3px;">${qrCodeUrl}</code>
          </p>
        </div>
        
        <div style="background-color: white; padding: 15px; border-radius: 6px; margin: 15px 0;">
          <h4>📅 Jaktperiod:</h4>
          <p><strong>Från:</strong> ${new Date(huntStartDate).toLocaleDateString('sv-SE')}</p>
          <p><strong>Till:</strong> ${new Date(huntEndDate).toLocaleDateString('sv-SE')}</p>
        </div>
        
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 6px; border-left: 4px solid #ffc107;">
          <h4>⚠️ Viktigt att komma ihåg:</h4>
          <ul>
            <li>QR-koden är endast giltig under jaktperioden</li>
            <li>Spara denna länk i din telefon för enkel åtkomst</li>
            <li>Följ alltid säkerhetsregler och lokala jaktriktlinjer</li>
            <li>Kontakta markägaren vid frågor</li>
          </ul>
        </div>
        
        <div class="footer">
          <p>Lycka till med jakten!</p>
          <p><small>Detta meddelande skickades från Huntcenter - ditt digitala jaktverktyg</small></p>
        </div>
      </div>
    </body>
    </html>
  `;

  const textContent = `
    Välkommen till Huntcenter - Inbjudan till Jaktmark
    
    Hej ${guestName}!
    
    Du har blivit inbjuden som gästjägare till ${propertyName}.
    
    Jaktperiod: ${new Date(huntStartDate).toLocaleDateString('sv-SE')} - ${new Date(huntEndDate).toLocaleDateString('sv-SE')}
    
    För att få tillgång till jaktmarken, använd denna länk:
    ${qrCodeUrl}
    
    Viktigt:
    - QR-koden är endast giltig under jaktperioden
    - Spara länken i din telefon för enkel åtkomst
    - Följ alltid säkerhetsregler och lokala jaktriktlinjer
    
    Lycka till med jakten!
    
    Huntcenter - ditt digitala jaktverktyg
  `;

  console.log(`📧 Sending guest invitation email:
    To: ${guestEmail}
    From: ${fromEmail}
    Property: ${propertyName}
    Guest: ${guestName}
    Hunt Period: ${huntStartDate} - ${huntEndDate}
    QR URL: ${qrCodeUrl}`);

  const success = await sendEmail({
    to: guestEmail,
    from: fromEmail,
    subject: `Inbjudan till jaktmark: ${propertyName}`,
    text: textContent,
    html: htmlContent,
  });

  if (success) {
    console.log(`✅ Guest invitation sent to ${guestEmail}. Check spam/junk folder if not received within 5 minutes.`);
  } else {
    console.error(`❌ Failed to send guest invitation to ${guestEmail}`);
  }

  return success;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  try {
    console.log(`Attempting email send:
      Provider: ${emailProvider.name}
      To: ${params.to}
      From: ${params.from}
      Subject: ${params.subject}`);
      
    const success = await emailProvider.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      html: params.html || '',
      text: params.text,
    });
    
    if (success) {
      console.log(`✅ Email sent successfully to ${params.to} via ${emailProvider.name}`);
    } else {
      console.log(`❌ Failed to send email to ${params.to} via ${emailProvider.name}`);
    }
    
    return success;
  } catch (error: any) {
    console.error(`Email error (${emailProvider.name}):`, error.message);
    return false;
  }
}