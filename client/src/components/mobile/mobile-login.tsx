import React, { useState } from 'react';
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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

          {/* Authentication form */}
          <div className="w-full space-y-4 mb-8">
            {/* Email input field */}
            <div className="relative" style={{ maxWidth: '320px', margin: '0 auto' }}>
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                <Mail className="w-5 h-5 text-black" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full bg-white text-black rounded-md pr-4 mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px',
                  paddingLeft: '48px',
                  border: '1px solid #e5e7eb'
                }}
              />
            </div>

            {/* Password input field */}
            <div className="relative" style={{ maxWidth: '320px', margin: '0 auto' }}>
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                <Lock className="w-5 h-5 text-black" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Lösenord"
                className="w-full bg-white text-black rounded-md pr-4 mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px',
                  paddingLeft: '48px',
                  border: '1px solid #e5e7eb'
                }}
              />
            </div>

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

            {/* Legal text under OK button */}
            <div className="px-4 text-center" style={{ maxWidth: '320px', margin: '0 auto' }}>
              <div style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '10px',
                fontWeight: 'normal',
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

          {/* Forgot password link */}
          <div className="mb-8">
            <button
              onClick={onForgotPassword}
              className="text-gray-600 hover:text-gray-800 transition-colors"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '14px',
                fontWeight: 'normal',
                textDecoration: 'underline'
              }}
            >
              Glömt ditt lösenord?
            </button>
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