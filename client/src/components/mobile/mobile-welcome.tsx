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
        {/* Create Account Button - positioned over black rectangle in SVG (x="34" y="316" width="321" height="62") */}
        <button
          onClick={onCreateAccount}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-black hover:bg-opacity-10 transition-colors"
          style={{
            left: '8.7%',    // 34/390 * 100%
            top: '37.4%',    // 316/844 * 100%
            width: '82.3%',  // 321/390 * 100%
            height: '7.3%'   // 62/844 * 100%
          }}
          aria-label="Skapa konto"
        />
        
        {/* Create Account Text Button - positioned specifically over the "Skapa konto" text within the black button */}
        <button
          onClick={onCreateAccount}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-white hover:bg-opacity-10 transition-colors"
          style={{
            left: '25%',     // Centered within black button
            top: '38.5%',    // Centered vertically within black button
            width: '50%',    // Width for text area
            height: '5%'     // Height for text area
          }}
          aria-label="Skapa konto text"
        />
        
        {/* Login Button - positioned over "Logga in på Huntbase" text area */}
        <button
          onClick={onLogin}
          className="absolute bg-transparent border-0 cursor-pointer hover:bg-gray-100 hover:bg-opacity-10 transition-colors"
          style={{
            left: '20%',     // Approximate center position
            top: '45%',      // Below the black button
            width: '60%',    // Wide enough for text
            height: '6%'     // Height for text area
          }}
          aria-label="Logga in på Huntbase"
        />
      </div>
    </div>
  );
}