// Emergency minimal imports only
import { Switch, Route } from "wouter";

function Router() {
  console.log('Emergency Router - minimal test');
  
  return (
    <Switch>
      <Route path="/navigate-to-stand">
        <div style={{ backgroundColor: 'blue', height: '100vh', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>
          EMERGENCY ROUTE WORKING
        </div>
      </Route>
      <Route path="/">
        <div style={{ backgroundColor: 'green', height: '100vh', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
          HOME ROUTE WORKING
        </div>
      </Route>
    </Switch>
  );
}

// Removed AuthenticatedRouter to eliminate all dependencies

function App() {
  console.log('EMERGENCY APP - MINIMAL TEST');
  
  try {
    return <Router />;
  } catch (error) {
    console.error('EMERGENCY App error:', error);
    return (
      <div style={{ color: 'red', padding: '20px', fontSize: '2rem' }}>
        <h1>EMERGENCY ERROR</h1>
        <p>{error instanceof Error ? error.message : 'Unknown error'}</p>
      </div>
    );
  }
}

export default App;
