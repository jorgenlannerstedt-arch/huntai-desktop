import type { Request } from 'express';

export function getBaseUrl(req: Request): string {
  // In production, use the actual domain
  const host = req.get('host') || 'localhost:5000';
  const protocol = req.secure || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  
  // For Replit deployments, always use https and the proper domain
  if (host.includes('.replit.') || host.includes('.repl.co')) {
    return `https://${host}`;
  }
  
  // For local development
  if (host.includes('localhost') || host.includes('127.0.0.1')) {
    return `${protocol}://${host}`;
  }
  
  // Default to https for any other domain
  return `https://${host}`;
}

export function getGuestAccessUrl(req: Request, qrCode: string): string {
  const baseUrl = getBaseUrl(req);
  return `${baseUrl}/guest-access/${qrCode}`;
}