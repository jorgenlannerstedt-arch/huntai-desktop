import { cn } from "@/lib/utils";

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
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12", 
    lg: "w-16 h-16"
  };

  return (
    <div className={cn("flex flex-col items-center justify-center", className)}>
      <div className={cn("relative", sizeClasses[size])}>
        {/* Fox animation video - will show fallback spinner if video fails to load */}
        <video 
          className="w-full h-full object-contain"
          autoPlay
          loop
          muted
          playsInline
          onError={(e) => {
            // Fallback to spinner if video fails
            const target = e.target as HTMLVideoElement;
            target.style.display = 'none';
            const fallback = target.nextElementSibling as HTMLElement;
            if (fallback) fallback.style.display = 'block';
          }}
        >
          <source src="/fox-loading.mp4" type="video/mp4" />
          <source src="/fox-loading.webm" type="video/webm" />
        </video>
        
        {/* Fallback spinning circle - hidden by default, shown if video fails */}
        <div 
          className="animate-spin rounded-full border-2 border-gray-300 border-t-green-600 w-full h-full absolute inset-0"
          style={{ display: 'none' }}
        ></div>
      </div>
      {text && (
        <p className="mt-2 text-sm text-gray-600 text-center">{text}</p>
      )}
    </div>
  );
}