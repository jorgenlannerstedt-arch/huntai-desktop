import React from 'react';
import welcomeSvg from "@assets/Welcome.svg";

interface MobileWelcomeProps {
  onLogin: () => void;
  onCreateAccount: () => void;
}

export function MobileWelcome({ onLogin, onCreateAccount }: MobileWelcomeProps) {
  return (
    <div className="h-screen w-full relative overflow-hidden">
      {/* SVG Background */}
      <img 
        src={welcomeSvg} 
        alt="Huntbase Welcome" 
        className="w-full h-full object-cover"
      />
      
      {/* Description text overlay - positioned between logo and login button */}
      <div className="absolute" style={{
        left: '13%',        // Approximate positioning to match SVG text area
        top: '23.10%',      // Moved up 60px total from original position
        width: '74%',       // Text width to match SVG layout
        height: '20%',      // Height for text area
        fontSize: '15px',   // Exact font size from SVG
        fontFamily: 'Inter, sans-serif',  // Font family from SVG
        color: 'black',     // Color from SVG
        fontWeight: 'normal', // Regular weight
        lineHeight: '1.2',  // Line height for readability
        textAlign: 'left',  // Left aligned like SVG
        pointerEvents: 'none' // Don't interfere with buttons
      }}>
        <p className="m-0">
          Huntbase är det optimala jaktverktyget för jägare, jaktlag och markägare. Bjud in jaktkamrater, dokumentera upplevelser och få överblick över din jaktmark med statistik och analyser.
        </p>
      </div>

      {/* ELLER text overlay - positioned exactly between the two lines */}
      <div className="absolute" style={{
        left: '50%',        // Centered horizontally
        top: '52%',         // Moved down to create more space under description
        transform: 'translateX(-50%)', // Center the text perfectly
        fontSize: '12px',   // Exact font size from SVG
        fontFamily: 'Inter, sans-serif',  // Font family from SVG
        color: 'black',     // Color from SVG
        fontWeight: 'normal', // Regular weight
        textAlign: 'center', // Center aligned
        pointerEvents: 'none' // Don't interfere with buttons
      }}>
        ELLER
      </div>

      {/* Copyright text overlay - positioned at bottom */}
      <div className="absolute" style={{
        left: '16.9%',      // Positioned to match SVG (x="66.0205" in 390px width)
        top: '97.3%',       // Positioned at bottom (y="821.636" in 844px height)
        fontSize: '10px',   // Inter Regular 10px
        fontFamily: 'Inter, sans-serif',  // Font family from SVG
        color: 'black',     // Color from SVG
        opacity: 0.5,       // Match SVG opacity
        fontWeight: 'normal', // Regular weight
        textAlign: 'left',  // Left aligned
        pointerEvents: 'none' // Don't interfere with buttons
      }}>
        Copyright Huntbase 2025 – Alla rättigheter förbehålles
      </div>

      {/* Invisible clickable areas positioned over the SVG buttons */}
      <div className="absolute inset-0">
        {/* Create Account Button - positioned over Create_account frame in SVG (x="38" y="422" width="317" height="53") */}
        <button
          onClick={onCreateAccount}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors"
          style={{
            left: '9.74%',    // 38/390 * 100% - exact positioning from Create_account frame
            top: '54.5%',     // Moved down to create more space under description
            width: '81.28%',  // 317/390 * 100% - exact width from Create_account frame
            height: '6.28%'   // 53/844 * 100% - exact height from Create_account frame
          }}
          aria-label="Skapa konto"
        />
        
        {/* Login Button - positioned over "Login to Huntbase" rectangle in SVG (x="34" y="316" width="321" height="62") */}
        <button
          onClick={onLogin}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-white hover:bg-opacity-10 transition-colors"
          style={{
            left: '8.72%',    // 34/390 * 100% - exact positioning from SVG
            top: '45%',       // Moved down to create more space under description
            width: '82.31%',  // 321/390 * 100% - exact width from SVG
            height: '7.35%'   // 62/844 * 100% - exact height from SVG
          }}
          aria-label="Logga in på Huntbase"
        />
      </div>
    </div>
  );
}