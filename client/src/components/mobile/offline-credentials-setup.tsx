import React, { useState } from 'react';
import { ChevronLeft, Mail, Lock, Wifi, WifiOff } from 'lucide-react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntcenterLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';
import { setupOfflineCredentials } from '@/services/mobile-auth';

interface OfflineCredentialsSetupProps {
  onBack: () => void;
  onComplete: () => void;
  userEmail?: string;
  authMethod: 'google' | 'apple';
}

export default function OfflineCredentialsSetup({
  onBack,
  onComplete,
  userEmail,
  authMethod
}: OfflineCredentialsSetupProps) {
  const [email, setEmail] = useState(userEmail || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSetupOfflineCredentials = async () => {
    setError('');
    
    if (!email || !password) {
      setError('Email och lösenord krävs');
      return;
    }

    if (password !== confirmPassword) {
      setError('Lösenorden matchar inte');
      return;
    }

    if (password.length < 6) {
      setError('Lösenordet måste vara minst 6 tecken');
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await setupOfflineCredentials(email, password);
      
      if (result.success) {
        onComplete();
      } else {
        setError(result.error || 'Kunde inte konfigurera offline-åtkomst');
      }
    } catch (err) {
      setError('Anslutningsfel');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={MobSplashBg} 
          alt="Huntcenter Mobile Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      
      {/* Content overlay */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Back button */}
        <div className="absolute top-4 left-4 z-20">
          <button
            onClick={onBack}
            className="p-2 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
            style={{ marginTop: '16px' }}
          >
            <ChevronLeft className="w-6 h-6 text-gray-700" />
          </button>
        </div>
        
        {/* Logo */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntcenterLogoVertical} 
            alt="Huntcenter Logo"
            className="w-32 h-auto"
          />
        </div>
        
        {/* Main content */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          
          {/* Title and explanation */}
          <div className="mb-6 text-center">
            <h1 className="text-gray-700 mb-4"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '20px',
                 fontWeight: 'normal'
               }}>
              Konfigurera offline-åtkomst
            </h1>
            
            <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 mb-4">
              <div className="flex items-center justify-center mb-2">
                <WifiOff className="w-5 h-5 text-orange-600 mr-2" />
                <span style={{ 
                  fontFamily: 'Rockwell, serif',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  color: '#d97706'
                }}>
                  Fungerar utan internet
                </span>
              </div>
              <p style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '12px',
                color: '#666',
                lineHeight: '1.4'
              }}>
                Du loggade in med {authMethod === 'google' ? 'Google' : 'Apple'}. För att kunna använda appen utan internetanslutning under jakt, sätt upp ett lösenord.
              </p>
            </div>
          </div>

          {/* Form */}
          <div className="w-full space-y-4 mb-8">
            {/* Email field */}
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="email"
                placeholder="Din e-postadress"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white text-black rounded-md mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  maxWidth: '320px',
                  height: '52px',
                  paddingLeft: '48px',
                  paddingRight: '16px',
                  margin: '0 auto',
                  display: 'block'
                }}
                readOnly={!!userEmail}
              />
            </div>

            {/* Password field */}
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="password"
                placeholder="Skapa ett lösenord"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white text-black rounded-md mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  maxWidth: '320px',
                  height: '52px',
                  paddingLeft: '48px',
                  paddingRight: '16px',
                  margin: '0 auto',
                  display: 'block'
                }}
              />
            </div>

            {/* Confirm password field */}
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="password"
                placeholder="Upprepa lösenordet"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-white text-black rounded-md mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  maxWidth: '320px',
                  height: '52px',
                  paddingLeft: '48px',
                  paddingRight: '16px',
                  margin: '0 auto',
                  display: 'block'
                }}
              />
            </div>

            {/* Error message */}
            {error && (
              <div className="text-red-600 text-center">
                <p style={{ 
                  fontFamily: 'Rockwell, serif',
                  fontSize: '14px'
                }}>
                  {error}
                </p>
              </div>
            )}

            {/* Setup button */}
            <button
              onClick={handleSetupOfflineCredentials}
              disabled={isLoading}
              className="w-full bg-blue-600 text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-400"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '16px',
                maxWidth: '320px',
                height: '52px',
                paddingTop: '4px',
                margin: '0 auto',
                display: 'block'
              }}
            >
              {isLoading ? 'Konfigurerar...' : 'Konfigurera offline-åtkomst'}
            </button>
          </div>

          {/* Skip option */}
          <div className="text-center">
            <button
              onClick={onComplete}
              className="text-gray-600 hover:text-gray-800 transition-colors"
              style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '14px',
                textDecoration: 'underline'
              }}
            >
              Hoppa över (endast online-åtkomst)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}