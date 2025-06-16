import type { Request } from 'express';

export function getBaseUrl(req: Request): string {
  // Get host and protocol information
  const host = req.get('host') || 'localhost:5000';
  const forwardedProto = req.get('x-forwarded-proto');
  const isSecure = req.secure || forwardedProto === 'https';
  
  // Check if we're in a production environment
  const isProduction = process.env.NODE_ENV === 'production' || 
                      host.includes('.replit.') || 
                      host.includes('.repl.co') ||
                      !host.includes('localhost');
  
  // For production environments, always use https
  if (isProduction) {
    return `https://${host}`;
  }
  
  // For local development, respect the original protocol
  const protocol = isSecure ? 'https' : 'http';
  return `${protocol}://${host}`;
}

export function getGuestAccessUrl(req: Request, qrCode: string): string {
  const baseUrl = getBaseUrl(req);
  return `${baseUrl}/guest-access/${qrCode}`;
}