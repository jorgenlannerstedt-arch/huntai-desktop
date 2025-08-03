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
  const [videoAttempted, setVideoAttempted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12", 
    lg: "w-16 h-16"
  };

  useEffect(() => {
    setVideoAttempted(true);
    
    // Set a longer timeout to show fallback if video doesn't load
    const timer = setTimeout(() => {
      if (videoRef.current && videoRef.current.readyState === 0) {
        console.log('Video failed to load after timeout, showing fallback spinner');
        setShowFallback(true);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const handleVideoError = () => {
    console.log('Video error occurred, showing fallback spinner');
    setShowFallback(true);
  };

  const handleVideoLoad = () => {
    console.log('Video loaded successfully, hiding fallback');
    setShowFallback(false);
  };

  return (
    <div className={cn("flex flex-col items-center justify-center", className)}>
      <div className={cn("relative", sizeClasses[size])}>
        {videoAttempted && !showFallback && (
          <video 
            ref={videoRef}
            className="w-full h-full object-contain"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            onError={handleVideoError}
            onLoadedData={handleVideoLoad}
            onCanPlay={() => {
              console.log('Video can play, hiding fallback');
              setShowFallback(false);
            }}
            style={{ display: showFallback ? 'none' : 'block' }}
          >
            <source src="/fox-loading.mp4" type="video/mp4" />
            <source src="/fox-loading.webm" type="video/webm" />
          </video>
        )}
        
        {(showFallback || !videoAttempted) && (
          <div className="animate-spin rounded-full border-2 border-gray-300 border-t-green-600 w-full h-full"></div>
        )}
      </div>
      {text && (
        <p className="mt-2 text-sm text-gray-600 text-center">{text}</p>
      )}
    </div>
  );
}