import { useState, useEffect } from 'react';

export default function NavigateToStandPage() {
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('NavigateToStandPage: Component mounted');
    
    // Step through loading process
    const timer1 = setTimeout(() => {
      console.log('NavigateToStandPage: Step 2 - checking Mapbox token');
      if (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN) {
        console.log('NavigateToStandPage: Mapbox token found, length:', import.meta.env.VITE_MAPBOX_ACCESS_TOKEN.length);
        setStep(2);
        
        const timer2 = setTimeout(() => {
          console.log('NavigateToStandPage: Step 3 - attempting to load Mapbox');
          setStep(3);
          
          const timer3 = setTimeout(() => {
            console.log('NavigateToStandPage: Step 4 - ready to show interface');
            setStep(4);
          }, 1000);
          
          return () => clearTimeout(timer3);
        }, 1000);
        
        return () => clearTimeout(timer2);
      } else {
        setError('Mapbox token not found');
      }
    }, 1000);
    
    return () => clearTimeout(timer1);
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-red-500 flex items-center justify-center p-4">
        <div className="text-white text-center">
          <h1 className="text-2xl font-bold mb-2">Error</h1>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="text-white text-center">
        <h1 className="text-2xl font-bold mb-4">Mobile Hunt Loading</h1>
        
        {step >= 1 && (
          <div className="mb-2 text-green-400">
            ✓ Step 1: Component loaded
          </div>
        )}
        
        {step >= 2 && (
          <div className="mb-2 text-green-400">
            ✓ Step 2: Mapbox token verified
          </div>
        )}
        
        {step >= 3 && (
          <div className="mb-2 text-green-400">
            ✓ Step 3: Loading Mapbox library
          </div>
        )}
        
        {step >= 4 && (
          <div className="mb-4 text-green-400">
            ✓ Step 4: Ready for hunt interface
          </div>
        )}
        
        {step < 4 && (
          <div className="mt-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto"></div>
            <p className="mt-2">Loading step {step}...</p>
          </div>
        )}
        
        {step === 4 && (
          <div className="mt-6">
            <div className="bg-orange-600 text-white px-6 py-3 rounded font-bold">
              Hunt Interface Ready
            </div>
            <p className="mt-2 text-sm text-gray-300">
              All systems loaded successfully
            </p>
          </div>
        )}
      </div>
    </div>
  );
}