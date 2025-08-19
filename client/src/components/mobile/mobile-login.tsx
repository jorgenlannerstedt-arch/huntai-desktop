import React, { useState } from 'react';
import { Mail, Lock, ChevronLeft } from 'lucide-react';
import googleIcon from '@assets/Figma/google-color-svgrepo-com.svg';
import appleIcon from '@assets/Figma/apple-logo-svgrepo-com.svg';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntcenterLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileLoginProps {
  onBack: () => void;
  onUnifiedLogin: () => void;
}

export default function MobileLogin({
  onBack,
  onUnifiedLogin
}: MobileLoginProps) {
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
            src={HuntcenterLogoVertical} 
            alt="Huntcenter Logo" 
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

          {/* Unified login button */}
          <div className="w-full space-y-4 mb-8">
            <button
              onClick={onUnifiedLogin}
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
              Logga in
            </button>
            
            {/* Help text */}
            <div className="text-center">
              <p className="text-gray-600 text-sm" style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '12px',
                maxWidth: '320px',
                margin: '0 auto',
                lineHeight: '1.4'
              }}>
                Fungerar med alla konton (e-post, Google, Apple)
              </p>
            </div>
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
            © 2025 Huntcenter
          </p>
        </div>
      </div>
    </div>
  );
}