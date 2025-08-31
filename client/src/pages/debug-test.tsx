import React, { useEffect, useState } from 'react';

export default function DebugTest() {
  const [errors, setErrors] = useState<string[]>([]);
  const [info, setInfo] = useState<string[]>([]);

  useEffect(() => {
    // Capture any JavaScript errors
    const errorHandler = (event: ErrorEvent) => {
      setErrors(prev => [...prev, `Error: ${event.message} at ${event.filename}:${event.lineno}`]);
    };

    const unhandledRejectionHandler = (event: PromiseRejectionEvent) => {
      setErrors(prev => [...prev, `Promise rejection: ${event.reason}`]);
    };

    window.addEventListener('error', errorHandler);
    window.addEventListener('unhandledrejection', unhandledRejectionHandler);

    // Log debug info
    setInfo([
      `User Agent: ${navigator.userAgent}`,
      `Screen: ${window.screen.width}x${window.screen.height}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight}`,
      `Location: ${window.location.href}`,
      `React loaded: ${typeof React !== 'undefined'}`,
      `Time: ${new Date().toISOString()}`
    ]);

    return () => {
      window.removeEventListener('error', errorHandler);
      window.removeEventListener('unhandledrejection', unhandledRejectionHandler);
    };
  }, []);

  return (
    <div style={{ 
      padding: '20px', 
      backgroundColor: 'white', 
      minHeight: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ color: 'green', fontSize: '20px' }}>Debug Test - React Loaded!</h1>
      
      <h2 style={{ color: 'blue', fontSize: '16px', marginTop: '20px' }}>System Info:</h2>
      {info.map((item, index) => (
        <div key={index} style={{ fontSize: '12px', margin: '5px 0', color: 'black' }}>
          {item}
        </div>
      ))}
      
      <h2 style={{ color: 'red', fontSize: '16px', marginTop: '20px' }}>Errors:</h2>
      {errors.length === 0 ? (
        <div style={{ color: 'green', fontSize: '14px' }}>No errors detected!</div>
      ) : (
        errors.map((error, index) => (
          <div key={index} style={{ fontSize: '12px', margin: '5px 0', color: 'red' }}>
            {error}
          </div>
        ))
      )}
    </div>
  );
}