import React from 'react';
import { Mail, Lock } from 'lucide-react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileLoginProps {
  onBack: () => void;
  onContinueEmail: () => void;
  onContinuePassword: () => void;
  onLoginOK: () => void;
  onForgotPassword: () => void;
}

export default function MobileLogin({
  onBack,
  onContinueEmail,
  onContinuePassword,
  onLoginOK,
  onForgotPassword
}: MobileLoginProps) {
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
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>
        
        {/* Logo at the top - slightly smaller than welcome screen */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntbaseLogoVertical} 
            alt="Huntbase Logo" 
            className="h-32 w-auto"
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
              Logga in
            </h1>
          </div>

          {/* Authentication buttons */}
          <div className="w-full space-y-4 mb-8">
            {/* Email button */}
            <button
              onClick={onContinueEmail}
              className="w-full bg-white text-black font-bold rounded-md flex items-center justify-start mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '16px',
                maxWidth: '320px',
                height: '52px',
                paddingTop: '8px',
                paddingLeft: '14px',
                paddingRight: '16px',
                margin: '0 auto'
              }}
            >
              <Mail className="w-5 h-5 mr-5" style={{ marginTop: '-4px' }} />
              Email
            </button>

            {/* Password button */}
            <button
              onClick={onContinuePassword}
              className="w-full bg-white text-black font-bold rounded-md flex items-center justify-start mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '16px',
                maxWidth: '320px',
                height: '52px',
                paddingTop: '8px',
                paddingLeft: '14px',
                paddingRight: '16px',
                margin: '0 auto'
              }}
            >
              <Lock className="w-5 h-5 mr-5" style={{ marginTop: '-4px' }} />
              Lösenord
            </button>

            {/* OK button */}
            <button
              onClick={onLoginOK}
              className="w-full bg-black text-white font-bold rounded-md flex items-center justify-center mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '16px',
                maxWidth: '320px',
                height: '52px',
                paddingTop: '4px',
                margin: '0 auto'
              }}
            >
              OK
            </button>
          </div>

          {/* Forgot password link */}
          <div className="mb-8">
            <button
              onClick={onForgotPassword}
              className="text-gray-600 hover:text-gray-800 transition-colors"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '12px',
                fontWeight: 'normal',
                textDecoration: 'underline'
              }}
            >
              Glömt ditt lösenord?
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
        
        {/* Copyright text at the bottom */}
        <div className="mt-auto pb-6 text-center">
          <p className="text-gray-600"
             style={{ 
               fontFamily: 'Rockwell, serif',
               fontSize: '10px',
               fontWeight: 'normal'
             }}>
            © 2025 Huntbase
          </p>
        </div>
      </div>
    </div>
  );
}