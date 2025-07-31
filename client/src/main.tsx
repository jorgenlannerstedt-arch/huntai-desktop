import { createRoot } from "react-dom/client";
import MinimalApp from "./MinimalApp";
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
    console.log('main.tsx: Rendering App component...');
    root.render(<MinimalApp />);
    console.log('main.tsx: App rendered successfully');
  }
} catch (error) {
  console.error('main.tsx: Error rendering app:', error);
  document.body.innerHTML = `<div style="color: red; padding: 20px;">Error: ${error}</div>`;
}
