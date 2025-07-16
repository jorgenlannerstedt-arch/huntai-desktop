import React from 'react';
import CreateAccountSvg from '@assets/Create Account.svg';

interface MobileCreateAccountProps {
  onContinueEmail: () => void;
  onContinueGoogle: () => void;
  onContinueApple: () => void;
  onBack: () => void;
}

export default function MobileCreateAccount({ 
  onContinueEmail, 
  onContinueGoogle, 
  onContinueApple, 
  onBack 
}: MobileCreateAccountProps) {
  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* SVG Background */}
      <img 
        src={CreateAccountSvg} 
        alt="Create Account" 
        className="w-full h-full object-cover min-h-screen"
      />
      
      {/* Copyright text overlay - positioned at bottom (x="66.0205" y="821.636") */}
      <div 
        className="absolute mobile-text-safe"
        style={{
          left: 'max(8px, 16.93%)',     // 66.0205/390 * 100% = 16.93%
          bottom: '2.65%',              // (844-821.636)/844 * 100% = 2.65%
          maxWidth: '70%',              // Prevent text from overflowing
          fontSize: 'clamp(9px, 2.5vw, 11px)',
          fontFamily: 'Inter, sans-serif',
          color: 'rgba(0, 0, 0, 0.5)',
          lineHeight: '1.2',
          textAlign: 'left',
          pointerEvents: 'none'
        }}
      >
        Copyright Huntbase 2025 – Alla rättigheter förbehålles
      </div>
      
      {/* Invisible clickable areas positioned over the SVG buttons */}
      <div className="absolute inset-0">
        {/* Continue with Email Button - positioned over Email box (x="34" y="250" width="321" height="62") */}
        <button
          onClick={onContinueEmail}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors rounded-md mobile-touch-target"
          style={{
            left: 'max(8px, 8.72%)',    // 34/390 * 100% = 8.72%
            top: '29.62%',              // 250/844 * 100% = 29.62%
            width: 'min(82.31%, calc(100vw - 16px))', // 321/390 * 100% = 82.31%
            height: 'max(44px, 7.35%)', // 62/844 * 100% = 7.35%
            minHeight: '44px',
            maxWidth: '320px',
            touchAction: 'manipulation'
          }}
          aria-label="Continue with Email"
        />
        
        {/* Continue with Google Button - positioned over Booble box (x="34" y="329" width="321" height="62") */}
        <button
          onClick={onContinueGoogle}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors rounded-md mobile-touch-target"
          style={{
            left: 'max(8px, 8.72%)',    // 34/390 * 100% = 8.72%
            top: '38.98%',              // 329/844 * 100% = 38.98%
            width: 'min(82.31%, calc(100vw - 16px))', // 321/390 * 100% = 82.31%
            height: 'max(44px, 7.35%)', // 62/844 * 100% = 7.35%
            minHeight: '44px',
            maxWidth: '320px',
            touchAction: 'manipulation'
          }}
          aria-label="Continue with Google"
        />
        
        {/* Continue with Apple Button - positioned over Apple box (x="34" y="405" width="321" height="62") */}
        <button
          onClick={onContinueApple}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors rounded-md mobile-touch-target"
          style={{
            left: 'max(8px, 8.72%)',    // 34/390 * 100% = 8.72%
            top: '47.99%',              // 405/844 * 100% = 47.99%
            width: 'min(82.31%, calc(100vw - 16px))', // 321/390 * 100% = 82.31%
            height: 'max(44px, 7.35%)', // 62/844 * 100% = 7.35%
            minHeight: '44px',
            maxWidth: '320px',
            touchAction: 'manipulation'
          }}
          aria-label="Continue with Apple"
        />
        
        {/* Back Button - positioned in top left corner */}
        <button
          onClick={onBack}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors rounded-md mobile-touch-target"
          style={{
            left: '16px',
            top: '16px',
            width: '44px',
            height: '44px',
            minHeight: '44px',
            touchAction: 'manipulation'
          }}
          aria-label="Go back"
        />
      </div>
    </div>
  );
}