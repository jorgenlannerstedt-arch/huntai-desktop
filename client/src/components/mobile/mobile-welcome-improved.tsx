import React from 'react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/ Web Save date/images/Huntbase_logo_vert.svg';

interface MobileWelcomeImprovedProps {
  onCreateAccount: () => void;
  onLogin: () => void;
  onDevActiveHunt?: () => void;
  onDevNavigate?: () => void;
}

export default function MobileWelcomeImproved({ 
  onCreateAccount, 
  onLogin,
  onDevActiveHunt,
  onDevNavigate
}: MobileWelcomeImprovedProps) {
  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={MobSplashBg} 
          alt="HuntAi Mobile Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      {/* Content overlay with proper React components */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Logo at the top with consistent positioning */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntbaseLogoVertical}
            alt="HuntAi Logo" 
            className="w-41 h-auto"
          />
        </div>
        
        {/* Main content positioned closer to logo */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          
          {/* Description text */}
          <div className="mb-6 px-2">
            <p className="text-gray-600 text-center mobile-text-safe"
               style={{ 
                 fontSize: 'clamp(17px, 4.4vw, 21px)',
                 lineHeight: '1.3',
                 wordBreak: 'keep-all',
                 overflowWrap: 'break-word'
               }}>
              HuntAi är det optimala jaktverktyget för jägare, jaktledare och markägare. Bjud in jaktkamrater, dokumentera upplevelser och få överblick över din jaktmark.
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
              height: '52px',
              paddingTop: '4px'
            }}
          >
            Logga in på HuntAi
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
            className="w-full bg-transparent text-black font-bold rounded-md mobile-touch-target flex items-center justify-center"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px'
            }}
          >
            Skapa konto
          </button>
          
          {/* DEV: Development buttons */}
          {onDevActiveHunt && (
            <div className="flex gap-3 w-full max-w-80 mt-6">
              <button
                onClick={onDevActiveHunt}
                className="flex-1 bg-orange-500 text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-orange-600 active:bg-orange-700 flex items-center justify-center"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '14px',
                  height: '52px',
                  paddingTop: '4px'
                }}
              >
                DEV: Active Hunt
              </button>
              <button
                onClick={onDevNavigate}
                className="flex-1 bg-purple-500 text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-purple-600 active:bg-purple-700 flex items-center justify-center"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '14px',
                  height: '52px',
                  paddingTop: '4px'
                }}
              >
                DEV: Navigate
              </button>
            </div>
          )}
        </div>
        
        {/* Middle 2/3 empty space */}
        <div className="flex-1"></div>
        
        {/* Copyright footer */}
        <div className="pb-6 px-4 text-center">
          <p className="text-black opacity-50 mobile-text-safe text-[12px]"
             style={{ 
               fontSize: 'clamp(9px, 2.5vw, 11px)',
               fontFamily: 'Inter, sans-serif'
             }}>©2025 HuntAi - Alla rättigheter förbehålles</p>
        </div>
      </div>
    </div>
  );
}