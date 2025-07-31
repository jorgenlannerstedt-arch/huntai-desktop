import { createRoot } from "react-dom/client";
import TestApp from "./TestApp";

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
    console.log('main.tsx: Rendering TestApp component...');
    root.render(<TestApp />);
    console.log('main.tsx: TestApp rendered successfully at:', new Date().toISOString());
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
