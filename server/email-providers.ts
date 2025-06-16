import { MailService } from '@sendgrid/mail';

export interface EmailProvider {
  name: string;
  send: (params: {
    to: string;
    from: string;
    subject: string;
    html: string;
    text?: string;
  }) => Promise<boolean>;
}

// SendGrid Provider
class SendGridProvider implements EmailProvider {
  name = 'SendGrid';
  private mailService: MailService;

  constructor() {
    this.mailService = new MailService();
    if (process.env.SENDGRID_API_KEY) {
      this.mailService.setApiKey(process.env.SENDGRID_API_KEY);
    }
  }

  async send(params: { to: string; from: string; subject: string; html: string; text?: string }): Promise<boolean> {
    if (!process.env.SENDGRID_API_KEY) {
      console.log('SendGrid API key not configured');
      return false;
    }

    try {
      await this.mailService.send({
        to: params.to,
        from: params.from,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      return true;
    } catch (error: any) {
      console.error('SendGrid error:', error.response?.body || error.message);
      return false;
    }
  }
}

// Resend Provider (populärt alternativ)
class ResendProvider implements EmailProvider {
  name = 'Resend';

  async send(params: { to: string; from: string; subject: string; html: string; text?: string }): Promise<boolean> {
    if (!process.env.RESEND_API_KEY) {
      console.log('Resend API key not configured');
      return false;
    }

    try {
      // Use Resend's default testing domain for unverified accounts
      const fromEmail = params.from.includes('@resend.dev') ? params.from : 'onboarding@resend.dev';
      
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: [params.to],
          from: fromEmail,
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Resend error:', errorText);
        return false;
      }

      const result = await response.json();
      console.log('Resend email sent successfully:', result.id);
      return true;
    } catch (error) {
      console.error('Resend error:', error);
      return false;
    }
  }
}

// Mailgun Provider
class MailgunProvider implements EmailProvider {
  name = 'Mailgun';

  async send(params: { to: string; from: string; subject: string; html: string; text?: string }): Promise<boolean> {
    if (!process.env.MAILGUN_API_KEY || !process.env.MAILGUN_DOMAIN) {
      console.log('Mailgun API key or domain not configured');
      return false;
    }

    try {
      const formData = new FormData();
      formData.append('from', params.from);
      formData.append('to', params.to);
      formData.append('subject', params.subject);
      formData.append('html', params.html);
      if (params.text) {
        formData.append('text', params.text);
      }

      const response = await fetch(`https://api.mailgun.net/v3/${process.env.MAILGUN_DOMAIN}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`api:${process.env.MAILGUN_API_KEY}`).toString('base64')}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Mailgun error:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Mailgun error:', error);
      return false;
    }
  }
}

// SMTP Provider (för egna servrar eller andra SMTP-tjänster)
class SMTPProvider implements EmailProvider {
  name = 'SMTP';

  async send(params: { to: string; from: string; subject: string; html: string; text?: string }): Promise<boolean> {
    // Denna skulle behöva nodemailer för full implementation
    console.log('SMTP provider not fully implemented - would need nodemailer package');
    return false;
  }
}

// Provider factory
export function createEmailProvider(): EmailProvider {
  // Försök providers i ordning baserat på tillgängliga API-nycklar
  if (process.env.RESEND_API_KEY) {
    console.log('Using Resend email provider');
    return new ResendProvider();
  }
  
  if (process.env.MAILGUN_API_KEY && process.env.MAILGUN_DOMAIN) {
    console.log('Using Mailgun email provider');
    return new MailgunProvider();
  }
  
  if (process.env.SENDGRID_API_KEY) {
    console.log('Using SendGrid email provider');
    return new SendGridProvider();
  }
  
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    console.log('Using SMTP email provider');
    return new SMTPProvider();
  }
  
  console.log('No email provider configured - using SendGrid as fallback');
  return new SendGridProvider();
}

export const emailProvider = createEmailProvider();