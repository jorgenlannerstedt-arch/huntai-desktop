import React from 'react';
import { Button } from "@/components/ui/button";
import welcomeSvg from "@assets/Welcome.svg";

interface MobileWelcomeProps {
  onLogin: () => void;
}

export function MobileWelcome({ onLogin }: MobileWelcomeProps) {
  return (
    <div 
      className="h-screen w-full flex flex-col justify-center items-center bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: `url(${welcomeSvg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Main content container positioned to match SVG layout */}
      <div className="absolute bottom-0 left-0 right-0 px-8 pb-20">
        {/* Login Button - Text button as shown in SVG */}
        <Button
          onClick={onLogin}
          variant="ghost"
          className="w-full h-16 text-gray-600 text-lg font-medium hover:text-gray-800 transition-colors"
        >
          Logga in på Huntbase
        </Button>
      </div>
    </div>
  );
}