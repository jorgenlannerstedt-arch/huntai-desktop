import { useEffect } from 'react';
import { playCompletionSound } from '@/utils/audio';

interface CompletionNotificationProps {
  message?: string;
  autoPlay?: boolean;
}

export default function CompletionNotification({ 
  message = "Kodning klar! 🎉", 
  autoPlay = true 
}: CompletionNotificationProps) {
  
  useEffect(() => {
    if (autoPlay) {
      // Small delay to ensure component is mounted
      const timer = setTimeout(() => {
        playCompletionSound();
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [autoPlay]);

  const handlePlaySound = () => {
    playCompletionSound();
  };

  return (
    <div className="fixed bottom-4 right-4 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2">
      <span>{message}</span>
      <button 
        onClick={handlePlaySound}
        className="text-white hover:text-green-200 transition-colors"
        title="Spela upp ljud igen"
      >
        🔊
      </button>
    </div>
  );
}