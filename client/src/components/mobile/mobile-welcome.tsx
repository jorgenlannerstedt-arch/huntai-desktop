import React from 'react';
import welcomeSvg from "@assets/Welcome.svg";

interface MobileWelcomeProps {
  onLogin: () => void;
  onCreateAccount: () => void;
}

export function MobileWelcome({ onLogin, onCreateAccount }: MobileWelcomeProps) {
  return (
    <div className="min-h-screen w-full relative overflow-hidden">
      {/* SVG Background */}
      <img 
        src={welcomeSvg} 
        alt="Huntbase Welcome" 
        className="w-full h-full object-cover min-h-screen"
      />
      
      {/* Description text overlay - positioned between logo and login button */}
      <div 
        className="absolute px-4 sm:px-6 md:px-8 mobile-text-safe mobile-safe-margins"
        style={{
          left: 'max(8px, 13%)',     // Responsive left positioning with minimum margin
          top: '23.10%',             // Moved up 60px total from original position
          width: 'min(74%, calc(100vw - 32px))', // Responsive width with viewport constraints
          maxWidth: '320px',         // Prevent text from becoming too wide on larger screens
          fontSize: 'clamp(14px, 3.8vw, 16px)', // Responsive font size
          fontFamily: 'Inter, sans-serif',  // Font family from SVG
          color: 'black',            // Color from SVG
          fontWeight: 'normal',      // Regular weight
          lineHeight: '1.3',         // Improved line height for better readability
          textAlign: 'left',         // Left aligned like SVG
          pointerEvents: 'none'      // Don't interfere with buttons
        }}
      >
        <p className="m-0 break-words">
          Huntbase är det optimala jaktverktyget för jägare, jaktlag och markägare. Bjud in jaktkamrater, dokumentera upplevelser och få överblick över din jaktmark med statistik och analyser.
        </p>
      </div>

      {/* ELLER text overlay - positioned exactly between the two lines */}
      <div 
        className="absolute"
        style={{
          left: '50%',        // Centered horizontally
          top: '47.49%',      // Moved down 2px from previous position
          transform: 'translateX(-50%)', // Center the text perfectly
          fontSize: 'clamp(11px, 3vw, 13px)', // Responsive font size
          fontFamily: 'Inter, sans-serif',  // Font family from SVG
          color: 'black',     // Color from SVG
          fontWeight: 'normal', // Regular weight
          textAlign: 'center', // Center aligned
          pointerEvents: 'none', // Don't interfere with buttons
          whiteSpace: 'nowrap' // Prevent text wrapping
        }}
      >
        ELLER
      </div>

      {/* Copyright text overlay - positioned at bottom */}
      <div 
        className="absolute px-4 sm:px-6"
        style={{
          left: '16.9%',      // Positioned to match SVG (x="66.0205" in 390px width)
          bottom: '2.7%',     // Use bottom instead of top for better responsive behavior
          fontSize: 'clamp(9px, 2.5vw, 11px)', // Responsive font size
          fontFamily: 'Inter, sans-serif',  // Font family from SVG
          color: 'black',     // Color from SVG
          opacity: 0.5,       // Match SVG opacity
          fontWeight: 'normal', // Regular weight
          textAlign: 'left',  // Left aligned
          pointerEvents: 'none', // Don't interfere with buttons
          maxWidth: '70%'     // Prevent text from extending too far
        }}
      >
        Copyright Huntbase 2025 – Alla rättigheter förbehålles
      </div>

      {/* Invisible clickable areas positioned over the SVG buttons */}
      <div className="absolute inset-0">
        {/* Create Account Button - positioned over Create_account frame in SVG (x="38" y="422" width="317" height="53") */}
        <button
          onClick={onCreateAccount}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors rounded-md mobile-touch-target"
          style={{
            left: 'max(8px, 9.74%)',    // Responsive left positioning with minimum margin
            top: '54.5%',               // Moved down to create more space under description
            width: 'min(81.28%, calc(100vw - 16px))', // Responsive width with maximum constraints
            height: 'max(44px, 6.28%)', // Minimum touch target height
            minHeight: '44px',          // Ensure minimum touch target for accessibility
            maxWidth: '320px',          // Prevent button from becoming too wide
            touchAction: 'manipulation' // Prevent double-tap zoom on mobile
          }}
          aria-label="Skapa konto"
        />
        
        {/* Login Button - positioned over "Login to Huntbase" rectangle in SVG (x="34" y="316" width="321" height="62") */}
        <button
          onClick={onLogin}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-white hover:bg-opacity-10 transition-colors rounded-md mobile-touch-target"
          style={{
            left: 'max(8px, 8.72%)',    // Responsive left positioning with minimum margin
            top: '45%',                 // Moved down to create more space under description
            width: 'min(82.31%, calc(100vw - 16px))', // Responsive width with maximum constraints
            height: 'max(48px, 7.35%)', // Minimum touch target height
            minHeight: '48px',          // Ensure minimum touch target for accessibility
            maxWidth: '320px',          // Prevent button from becoming too wide
            touchAction: 'manipulation' // Prevent double-tap zoom on mobile
          }}
          aria-label="Logga in på Huntbase"
        />
      </div>
    </div>
  );
}