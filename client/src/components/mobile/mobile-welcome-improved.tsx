import React from 'react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileWelcomeImprovedProps {
  onCreateAccount: () => void;
  onLogin: () => void;
}

export default function MobileWelcomeImproved({ 
  onCreateAccount, 
  onLogin 
}: MobileWelcomeImprovedProps) {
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
        {/* Logo at the top with consistent positioning */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '32px' }}>
          <img 
            src={HuntbaseLogoVertical} 
            alt="Huntbase Logo" 
            className="w-32 h-auto"
          />
        </div>
        
        {/* Main content positioned 180px from top */}
        <div className="flex flex-col items-center px-4 max-w-md mx-auto w-full" style={{ paddingTop: '180px' }}>
          
          {/* Description text */}
          <div className="mb-12 px-4">
            <p className="text-black text-center leading-relaxed mobile-text-safe"
               style={{ 
                 fontSize: 'clamp(16px, 4vw, 18px)',
                 fontFamily: 'Inter, sans-serif',
                 lineHeight: '1.6'
               }}>
              Huntbase är det optimala jaktverktyget för jägare, jaktlag och markägare. 
              Bjud in jaktkamrater, dokumentera upplevelser och få överblick över din 
              jaktmark med statistik och analyser.
            </p>
          </div>
          
          {/* Login button */}
          <button
            onClick={onLogin}
            className="w-full bg-black text-white font-bold rounded-md mb-6 mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900 flex items-center justify-center"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px'
            }}
          >
            Logga in på Huntbase
          </button>
          
          {/* Divider */}
          <div className="flex items-center w-full mb-6 max-w-80">
            <div className="flex-1 border-t border-black"></div>
            <span className="px-4 text-black" style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>ELLER</span>
            <div className="flex-1 border-t border-black"></div>
          </div>
          
          {/* Create account button */}
          <button
            onClick={onCreateAccount}
            className="w-full bg-white text-black font-bold rounded-md border-2 border-black mobile-touch-target transition-colors hover:bg-gray-100 active:bg-gray-200 flex items-center justify-center"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px'
            }}
          >
            Skapa konto
          </button>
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
            Copyright Huntbase 2025 – Alla rättigheter förbehålles
          </p>
        </div>
      </div>
    </div>
  );
}