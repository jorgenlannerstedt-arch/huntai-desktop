import { createRoot } from "react-dom/client";
import "./index.css";

try {
  console.log('main.tsx: Starting app...');
  const rootElement = document.getElementById("root");
  
  if (!rootElement) {
    console.error('main.tsx: Root element not found');
    document.body.innerHTML = '<div style="color: red; padding: 20px;">Error: Root element not found</div>';
  } else {
    console.log('main.tsx: Root element found, creating React root...');
    const root = createRoot(rootElement);
    console.log('main.tsx: Rendering simple test component...');
    
    // Simple test component first
    root.render(
      <div style={{ padding: '40px', fontFamily: 'Arial, sans-serif' }}>
        <h1>React Test - Working!</h1>
        <p>If you can see this, React is loading correctly.</p>
        <p>Current URL: {window.location.href}</p>
      </div>
    );
    console.log('main.tsx: Test component rendered successfully');
  }
} catch (error) {
  console.error('main.tsx: Error rendering app:', error);
  document.body.innerHTML = `<div style="color: red; padding: 20px;">Error: ${error}</div>`;
}
