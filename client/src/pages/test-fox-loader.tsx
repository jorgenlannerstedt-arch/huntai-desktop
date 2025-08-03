import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FoxLoader } from "@/components/ui/fox-loader";

export default function TestFoxLoader() {
  const [showOverlay, setShowOverlay] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Fox Loader Test</h1>
        
        {/* Different sizes */}
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold mb-4">Raw Video Test</h2>
            <div className="mb-8">
              <h3 className="text-lg mb-2">Direct Video Element (80px):</h3>
              <video 
                autoPlay 
                loop 
                muted 
                playsInline
                width={80}
                height={80}
                className="border-2 border-red-500"
                onLoadStart={() => console.log('Direct video loading started')}
                onCanPlay={() => console.log('Direct video can play')}
                onError={(e) => console.error('Direct video error:', e)}
              >
                <source src="/fox-loading.webm" type="video/webm" />
                <source src="/fox-loading.mp4" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Different Sizes</h2>
            <div className="flex items-center gap-8">
              <div className="text-center">
                <FoxLoader size={40} message="Small (40px)" />
                <div className="text-xs text-red-500 mt-1">DEBUG: Text should be above</div>
              </div>
              <div className="text-center">
                <FoxLoader size={60} message="Medium (60px)" />
                <div className="text-xs text-red-500 mt-1">DEBUG: Text should be above</div>
              </div>
              <div className="text-center">
                <FoxLoader size={80} message="Large (80px)" />
                <div className="text-xs text-red-500 mt-1">DEBUG: Text should be above</div>
              </div>
              <div className="text-center">
                <FoxLoader size={100} message="Extra Large (100px)" />
                <div className="text-xs text-red-500 mt-1">DEBUG: Text should be above</div>
              </div>
            </div>
          </div>

          {/* Different backgrounds */}
          <div>
            <h2 className="text-xl font-semibold mb-4">On Different Backgrounds</h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-100 p-8 rounded-lg text-center">
                <FoxLoader size={60} message="Blue background" />
              </div>
              <div className="bg-green-100 p-8 rounded-lg text-center">
                <FoxLoader size={60} message="Green background" />
              </div>
              <div className="bg-gray-800 p-8 rounded-lg text-center">
                <FoxLoader size={60} message="Dark background" className="text-white" />
              </div>
            </div>
          </div>

          {/* Overlay test */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Overlay Test</h2>
            <Button onClick={() => setShowOverlay(true)}>
              Show Loading Overlay
            </Button>
          </div>
        </div>

        {/* Loading overlay */}
        {showOverlay && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="bg-white/90 backdrop-blur-md rounded-lg p-6 shadow-lg">
              <FoxLoader size={80} message="Loading overlay example..." />
              <Button 
                onClick={() => setShowOverlay(false)}
                className="mt-4 w-full"
                variant="outline"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}