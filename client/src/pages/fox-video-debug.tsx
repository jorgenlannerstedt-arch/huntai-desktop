import { useState, useRef } from 'react';

export default function FoxVideoDebug() {
  const [videoStatus, setVideoStatus] = useState('Loading...');
  const [videoError, setVideoError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoLoad = () => {
    setVideoStatus('Video loaded successfully!');
  };

  const handleVideoError = (e: any) => {
    setVideoStatus('Video failed to load');
    setVideoError(JSON.stringify(e, null, 2));
  };

  const handleCanPlay = () => {
    setVideoStatus('Video can play');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Fox Video Debug
        </h1>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Video Status</h2>
          <p className="mb-4">Status: <span className="font-mono">{videoStatus}</span></p>
          {videoError && (
            <div className="bg-red-50 border border-red-200 rounded p-4">
              <p className="text-red-600 font-semibold">Error:</p>
              <pre className="text-sm text-red-500">{videoError}</pre>
            </div>
          )}
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-xl font-semibold mb-4">Direct Video Test</h2>
          <div className="flex justify-center">
            <video 
              ref={videoRef}
              className="w-24 h-24 object-contain border border-gray-300"
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              onLoadedData={handleVideoLoad}
              onError={handleVideoError}
              onCanPlay={handleCanPlay}
            >
              <source src="/fox-loading.mp4" type="video/mp4" />
              <source src="/fox-loading.webm" type="video/webm" />
              Your browser does not support the video tag.
            </video>
          </div>
          <p className="mt-4 text-sm text-gray-600">
            This should show your fox animation if the files are working correctly
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">File Access Test</h2>
          <div className="space-y-2">
            <p>MP4 file: <a href="/fox-loading.mp4" target="_blank" className="text-blue-600 hover:underline">/fox-loading.mp4</a></p>
            <p>WebM file: <a href="/fox-loading.webm" target="_blank" className="text-blue-600 hover:underline">/fox-loading.webm</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}