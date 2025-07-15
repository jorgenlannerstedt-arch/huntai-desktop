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
      
      {/* Invisible clickable areas positioned over the SVG buttons */}
      <div className="absolute inset-0">
        {/* Create Account Button - positioned over Create_account frame in SVG (x="38" y="422" width="317" height="53") */}
        <button
          onClick={onCreateAccount}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors"
          style={{
            left: '9.74%',    // 38/390 * 100% - exact positioning from Create_account frame
            top: '50%',       // 422/844 * 100% - exact positioning from Create_account frame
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
            top: '37.44%',    // 316/844 * 100% - exact positioning from SVG
            width: '82.31%',  // 321/390 * 100% - exact width from SVG
            height: '7.35%'   // 62/844 * 100% - exact height from SVG
          }}
          aria-label="Logga in på Huntbase"
        />
      </div>
    </div>
  );
}