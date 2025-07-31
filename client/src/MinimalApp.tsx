import React from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";

// Create very simple components to test
function SimpleLanding() {
  return (
    <div style={{ padding: '20px', textAlign: 'center', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <h1 style={{ color: '#333', marginBottom: '20px' }}>Huntbase Login</h1>
      <p style={{ color: '#666', marginBottom: '30px' }}>Please log in to continue</p>
      <button 
        style={{ 
          padding: '12px 24px', 
          backgroundColor: '#2563eb', 
          color: 'white', 
          border: 'none', 
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '16px'
        }}
        onClick={() => window.location.href = '/api/login'}
      >
        Logga in
      </button>
    </div>
  );
}

function SimpleHome() {
  return (
    <div style={{ padding: '20px', textAlign: 'center', minHeight: '100vh' }}>
      <h1 style={{ color: '#333' }}>Welcome to Huntbase</h1>
      <p style={{ color: '#666' }}>You are successfully logged in!</p>
    </div>
  );
}

function SimpleAuth() {
  // Very basic auth check without useAuth hook
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);

  React.useEffect(() => {
    fetch('/api/auth/user', { credentials: 'include' })
      .then(res => {
        if (res.ok) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      })
      .catch(() => setIsAuthenticated(false))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', minHeight: '100vh' }}>
        <div>Loading...</div>
      </div>
    );
  }

  return isAuthenticated ? <SimpleHome /> : <SimpleLanding />;
}

function MinimalRouter() {
  console.log('MinimalRouter component rendered');
  
  return (
    <Switch>
      <Route path="/" component={SimpleAuth} />
      <Route>
        {() => <SimpleAuth />}
      </Route>
    </Switch>
  );
}

function MinimalApp() {
  console.log('MinimalApp component rendered');
  
  try {
    return (
      <QueryClientProvider client={queryClient}>
        <div style={{ minHeight: '100vh' }}>
          <MinimalRouter />
        </div>
      </QueryClientProvider>
    );
  } catch (error) {
    console.error('MinimalApp component error:', error);
    return (
      <div style={{ color: 'red', padding: '20px', minHeight: '100vh' }}>
        <h1>MinimalApp Error</h1>
        <p>{error instanceof Error ? error.message : 'Unknown error'}</p>
        <pre>{error instanceof Error ? error.stack : String(error)}</pre>
      </div>
    );
  }
}

export default MinimalApp;