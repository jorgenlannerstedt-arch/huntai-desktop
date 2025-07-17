import React from 'react';
import { Mail, ChevronLeft } from 'lucide-react';
import googleIcon from '@assets/Figma/google-color-svgrepo-com.svg';
import appleIcon from '@assets/Figma/apple-logo-svgrepo-com.svg';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileCreateAccountProps {
  onBack: () => void;
  onContinueEmail: () => void;
  onContinueGoogle: () => void;
  onContinueApple: () => void;
}

export default function MobileCreateAccount({
  onBack,
  onContinueEmail,
  onContinueGoogle,
  onContinueApple
}: MobileCreateAccountProps) {
  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={MobSplashBg} 
          alt="Huntbase Mobile Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      
      {/* Content overlay with proper React components */}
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
        
        {/* Logo at the top - slightly smaller than welcome screen */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntbaseLogoVertical} 
            alt="Huntbase Logo"
            className="w-32 h-auto"
          />
        </div>
        
        {/* Main content positioned closer to logo */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          
          {/* Title */}
          <div className="mb-4">
            <h1 className="text-gray-700 text-center"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '20px',
                 fontWeight: 'normal'
               }}>
              Skapa ditt konto
            </h1>
          </div>

          {/* Authentication button */}
          <div className="w-full mb-8">
            {/* Email button */}
            <button
              onClick={onContinueEmail}
              className="w-full bg-black text-white font-bold rounded-md flex items-center justify-center mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900"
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
              <Mail className="w-5 h-5 mr-2" />
              Skapa konto
            </button>
          </div>

          {/* Legal text */}
          <div className="px-4 text-center mb-6">
            <div style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '10px',
              fontWeight: 'normal',
              maxWidth: '320px',
              margin: '0 auto',
              color: '#666',
              height: '24px',
              overflow: 'hidden'
            }}>
              <span style={{ 
                display: 'block',
                lineHeight: '12px',
                height: '12px',
                marginBottom: '0px'
              }}>
                Genom att fortsätta godkänner du vårt{' '}
                <span 
                  onClick={() => console.log('User agreement clicked')}
                  style={{ 
                    textDecoration: 'underline',
                    cursor: 'pointer'
                  }}
                >
                  Användaravtal
                </span>
              </span>
              <span style={{ 
                display: 'block',
                lineHeight: '12px',
                height: '12px'
              }}>
                och bekräftar att du förstår vår{' '}
                <span 
                  onClick={() => console.log('Privacy policy clicked')}
                  style={{ 
                    textDecoration: 'underline',
                    cursor: 'pointer'
                  }}
                >
                  Integritetspolicy
                </span>
                .
              </span>
            </div>
          </div>
        </div>
        
        {/* Middle 2/3 empty space */}
        <div className="flex-1"></div>
        
        {/* Copyright footer */}
        <div className="pb-6 px-4 text-center">
          <p className="text-black opacity-50 mobile-text-safe"
             style={{ 
               fontSize: 'clamp(9px, 2.5vw, 11px)',
               fontFamily: 'Inter, sans-serif'
             }}>
            © 2025 Huntbase
          </p>
        </div>
      </div>
    </div>
  );
}