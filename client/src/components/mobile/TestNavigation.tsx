export default function TestNavigation() {
  console.log('TestNavigation component rendered successfully');
  
  return (
    <div className="min-h-screen bg-green-900 flex items-center justify-center">
      <div className="text-white text-center">
        <h1 className="text-2xl font-bold mb-4">Navigation Test</h1>
        <p>If you see this, the basic component loads successfully.</p>
        <p>The issue is in the main NavigateToStand component.</p>
        <p>Check console for "TestNavigation component rendered successfully"</p>
      </div>
    </div>
  );
}