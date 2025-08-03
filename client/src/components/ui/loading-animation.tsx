import { cn } from "@/lib/utils";
import { useState, useRef, useEffect } from "react";

interface LoadingAnimationProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  className?: string;
}

export function LoadingAnimation({ 
  size = "md", 
  text, 
  className 
}: LoadingAnimationProps) {
  const [showFallback, setShowFallback] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12", 
    lg: "w-16 h-16"
  };

  useEffect(() => {
    // Set a timeout to show fallback if video doesn't load quickly
    const timer = setTimeout(() => {
      if (videoRef.current && videoRef.current.readyState === 0) {
        setShowFallback(true);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const handleVideoError = () => {
    setShowFallback(true);
  };

  const handleVideoLoad = () => {
    setShowFallback(false);
  };

  return (
    <div className={cn("flex flex-col items-center justify-center", className)}>
      <div className={cn("relative", sizeClasses[size])}>
        {!showFallback && (
          <video 
            ref={videoRef}
            className="w-full h-full object-contain"
            autoPlay
            loop
            muted
            playsInline
            onError={handleVideoError}
            onLoadedData={handleVideoLoad}
          >
            <source src="/fox-loading.mp4" type="video/mp4" />
            <source src="/fox-loading.webm" type="video/webm" />
          </video>
        )}
        
        {showFallback && (
          <div className="animate-spin rounded-full border-2 border-gray-300 border-t-green-600 w-full h-full"></div>
        )}
      </div>
      {text && (
        <p className="mt-2 text-sm text-gray-600 text-center">{text}</p>
      )}
    </div>
  );
}