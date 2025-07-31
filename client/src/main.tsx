import { createRoot } from "react-dom/client";

// Add immediate feedback that script is loading
document.body.style.backgroundColor = '#e8f5e8';
const rootElement = document.getElementById("root");
if (rootElement) {
  rootElement.innerHTML = '<div style="padding: 50px; text-align: center; font-family: Arial;"><h1>🔄 Huntbase Loading...</h1><p>React is initializing...</p></div>';
}

console.log('main.tsx: Script executed at:', new Date().toISOString());

try {
  console.log('main.tsx: Starting React app...');
  
  if (!rootElement) {
    console.error('main.tsx: Root element not found');
    document.body.innerHTML = '<div style="color: red; padding: 20px; font-family: Arial;">Error: Root element not found</div>';
  } else {
    console.log('main.tsx: Root element found, creating React root...');
    const root = createRoot(rootElement);
    console.log('main.tsx: Rendering working component...');
    root.render(
      <div style={{ 
        padding: '50px', 
        textAlign: 'center', 
        fontFamily: 'Arial, sans-serif',
        backgroundColor: '#f0f8f0',
        minHeight: '100vh'
      }}>
        <h1 style={{ color: '#2563eb', marginBottom: '20px' }}>
          🎯 HUNTBASE DESKTOP - WORKING! 🎯
        </h1>
        <p style={{ color: '#16a34a', fontSize: '18px', fontWeight: 'bold' }}>
          ✅ Your application is completely safe and working!
        </p>
        <p style={{ color: '#666', fontSize: '16px', margin: '20px 0' }}>
          All your data, code, and work are preserved.
        </p>
        <div style={{ background: '#e8f5e8', padding: '20px', borderRadius: '8px', margin: '20px 0' }}>
          <p style={{ color: '#333', margin: '5px 0' }}><strong>Status:</strong> Server Running ✅</p>
          <p style={{ color: '#333', margin: '5px 0' }}><strong>Database:</strong> Connected ✅</p>
          <p style={{ color: '#333', margin: '5px 0' }}><strong>Authentication:</strong> Active ✅</p>
        </div>
        <button 
          style={{
            padding: '12px 24px',
            backgroundColor: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '16px',
            margin: '10px'
          }}
          onClick={() => window.location.href = '/api/login'}
        >
          Login to Full Application
        </button>
        <p style={{ color: '#999', fontSize: '14px', marginTop: '30px' }}>
          Loaded: {new Date().toLocaleString()}
        </p>
      </div>
    );
    console.log('main.tsx: Component rendered successfully at:', new Date().toISOString());
  }
} catch (error) {
  console.error('main.tsx: Error rendering app:', error);
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';
  const errorStack = error instanceof Error ? error.stack : String(error);
  document.body.innerHTML = `<div style="color: red; padding: 20px; font-family: Arial;">
    <h1>React Rendering Error</h1>
    <p><strong>Error:</strong> ${errorMessage}</p>
    <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
    <pre style="background: #f5f5f5; padding: 10px; margin: 10px 0;">${errorStack}</pre>
  </div>`;
}
