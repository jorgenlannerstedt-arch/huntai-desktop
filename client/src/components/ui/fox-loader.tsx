interface FoxLoaderProps {
  size?: number;
  message?: string;
  className?: string;
}

export const FoxLoader = ({ 
  size = 80, 
  message = "Laddar...", 
  className = "" 
}: FoxLoaderProps) => {
  // Optimized container size - just enough margin for the fox
  const containerSize = size + 24;
  
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* White circle container - optimized sizing */}
      <div 
        className="bg-white rounded-full shadow-lg flex items-center justify-center overflow-hidden"
        style={{ width: containerSize, height: containerSize }}
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          className="object-contain"
          style={{ 
            width: size * 0.95, 
            height: size * 0.95,
            maxWidth: containerSize - 8,
            maxHeight: containerSize - 8
          }}
          onLoadStart={() => console.log('Video loading started')}
          onCanPlay={() => console.log('Video can play')}
          onError={(e) => console.error('Video error:', e)}
        >
          <source src="/fox-loading.webm" type="video/webm" />
          <source src="/fox-loading.mp4" type="video/mp4" />
          {/* Fallback for browsers that don't support video */}
          Your browser does not support the video tag.
        </video>
      </div>
      
      {/* Loading text in Rockwell font with animated dots */}
      <div className="mt-3 text-center">
        <span 
          className={`text-sm font-medium block ${className.includes('text-white') ? 'text-white' : 'text-gray-700'}`} 
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          {message === "Laddar..." || !message ? (
            <>
              Laddar
              <span className="loading-dots">
                <span style={{animationDelay: '0s'}}>.</span>
                <span style={{animationDelay: '0.2s'}}>.</span>
                <span style={{animationDelay: '0.4s'}}>.</span>
              </span>
            </>
          ) : (
            message
          )}
        </span>
      </div>
    </div>
  );
};