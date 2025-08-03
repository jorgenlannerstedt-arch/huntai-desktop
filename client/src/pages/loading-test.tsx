import { LoadingAnimation } from '@/components/ui/loading-animation';

export default function LoadingTest() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Fox Loading Animation Test
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Small Size */}
          <div className="bg-white p-6 rounded-lg shadow-lg text-center">
            <h2 className="text-lg font-semibold mb-4">Small (32px)</h2>
            <LoadingAnimation size="sm" text="Laddar..." />
          </div>
          
          {/* Medium Size */}
          <div className="bg-white p-6 rounded-lg shadow-lg text-center">
            <h2 className="text-lg font-semibold mb-4">Medium (48px)</h2>
            <LoadingAnimation size="md" text="Hämtar data..." />
          </div>
          
          {/* Large Size */}
          <div className="bg-white p-6 rounded-lg shadow-lg text-center">
            <h2 className="text-lg font-semibold mb-4">Large (64px)</h2>
            <LoadingAnimation size="lg" text="Bearbetar..." />
          </div>
        </div>
        
        {/* Dark Background Example */}
        <div className="bg-gray-800 p-8 rounded-lg">
          <h2 className="text-lg font-semibold mb-4 text-white text-center">Dark Background</h2>
          <LoadingAnimation size="md" text="Letar efter aktiva jakter..." className="text-white" />
        </div>
        
        <div className="bg-blue-50 p-6 rounded-lg text-center">
          <p className="text-gray-600 mb-4">
            <strong>Instructions:</strong><br/>
            1. Convert your .mov file to MP4 and WebM formats<br/>
            2. Add the files as <code>public/fox-loading.mp4</code> and <code>public/fox-loading.webm</code><br/>
            3. Refresh this page to see your fox animation!
          </p>
          <p className="text-sm text-gray-500">
            Currently showing fallback spinner animation until video files are added.
          </p>
        </div>
      </div>
    </div>
  );
}