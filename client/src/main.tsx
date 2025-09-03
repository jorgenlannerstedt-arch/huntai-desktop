import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

try {
  console.log('main.tsx: Starting app...');
  const rootElement = document.getElementById("root");
  
  if (!rootElement) {
    console.error('main.tsx: Root element not found');
    const errorDiv = document.createElement('div');
    errorDiv.style.color = 'red';
    errorDiv.style.padding = '20px';
    errorDiv.textContent = 'Error: Root element not found';
    document.body.appendChild(errorDiv);
  } else {
    console.log('main.tsx: Root element found, creating React root...');
    const root = createRoot(rootElement);
    console.log('main.tsx: Rendering App component...');
    root.render(<App />);
    console.log('main.tsx: App rendered successfully');
  }
} catch (error) {
  console.error('main.tsx: Error rendering app:', error);
  const errorDiv = document.createElement('div');
  errorDiv.style.color = 'red';
  errorDiv.style.padding = '20px';
  errorDiv.textContent = `Error: ${error}`;
  document.body.appendChild(errorDiv);
}
