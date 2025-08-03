export default function SimpleVideoTest() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Simple Video Test
        </h1>
        
        <div className="bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-xl font-semibold mb-4">Basic Video Element</h2>
          <div className="flex justify-center">
            <video 
              className="w-32 h-32 border border-gray-300"
              controls
              loop
              muted
              playsInline
              onError={(e) => {
                console.error('Video error:', e);
                console.error('Video element error:', (e.target as HTMLVideoElement).error);
              }}
              onLoadStart={() => console.log('Video load started')}
              onLoadedData={() => console.log('Video data loaded')}
              onCanPlay={() => console.log('Video can play')}
            >
              <source src="/fox-loading.webm" type="video/webm" />
              <source src="/fox-loading.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          </div>
          <p className="mt-4 text-sm text-gray-600">
            This basic video should show your fox animation with controls visible
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Direct File Links</h2>
          <div className="space-y-2">
            <p>WebM: <a href="/fox-loading.webm" target="_blank" className="text-blue-600 hover:underline">/fox-loading.webm</a></p>
            <p>MP4: <a href="/fox-loading.mp4" target="_blank" className="text-blue-600 hover:underline">/fox-loading.mp4</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}