import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { HuntingModeProvider } from "@/contexts/HuntingModeContext";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import AddHunt from "@/pages/add-hunt";
import HuntList from "@/pages/hunt-list";
import HuntDetail from "@/pages/hunt-detail";
import Friends from "@/pages/friends";
import FriendTrophies from "@/pages/friend-trophies";

import Settings from "@/pages/settings";
import Admin from "@/pages/admin";
import Properties from "@/pages/properties";
import CreateProperty from "@/pages/create-property";
import PropertyDetail from "@/pages/property-detail";

import GuestAccess from "@/pages/guest-access-simple";

import HuntInvitations from "@/pages/hunt-invitations";
import HuntPassAssignment from "@/pages/hunt-pass-assignment";
import MobileHunt from "@/pages/mobile-hunt";
import HuntStart from "@/pages/hunt-start";
import Statistics from "@/pages/statistics";
import MobileApp from "@/pages/mobile-app";
import MobileAppSimple from "@/pages/mobile-app-simple";
import MobileBasic from "@/pages/mobile-basic";
import MobileShowcase from "@/pages/mobile-showcase";
import HuntNavigationTest from "@/pages/hunt-navigation-test";
import { TestTracking } from "@/components/mobile/test-tracking";
import SimpleMobileTest from "@/components/mobile/simple-mobile-test";
import MapboxTest from "@/components/mobile/MapboxTest";
import MapboxHuntingTest from "@/pages/mapbox-hunting-test";
import NavigateToStandPage from "@/pages/navigate-to-stand";

function Router() {
  console.log('Router component rendered');
  
  // Skip authentication check for /mobile route
  return (
    <Switch>
      <Route path="/guest-access/:qrCode" component={GuestAccess} />
      <Route path="/mobile" component={MobileBasic} />
      <Route path="/mobile-showcase" component={MobileShowcase} />
      <Route path="/hunt-navigation-test" component={HuntNavigationTest} />
      <Route path="/test-tracking">
        {() => <TestTracking huntId={25} userId="test-user-123" />}
      </Route>
      <Route path="/simple-mobile-test" component={SimpleMobileTest} />
      <Route path="/mapbox-test" component={MapboxTest} />
      <Route path="/mapbox-hunting-test" component={MapboxHuntingTest} />
      <Route path="/navigate-to-stand">
        {() => {
          // Direct HTML rendering to bypass React component issues
          return (
            <div 
              style={{
                minHeight: '100vh',
                backgroundColor: '#1f2937',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontFamily: 'Arial, sans-serif'
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                  DIRECT HTML TEST
                </h1>
                <p style={{ fontSize: '1.2rem', marginBottom: '2rem' }}>
                  If you see this, React routing works
                </p>
                <div 
                  style={{
                    backgroundColor: '#f97316',
                    color: 'white',
                    padding: '1rem 2rem',
                    borderRadius: '0.5rem',
                    fontWeight: 'bold'
                  }}
                >
                  Mobile Hunt Interface - Basic Test
                </div>
              </div>
            </div>
          );
        }}
      </Route>
      <Route path="/" component={AuthenticatedRouter} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedRouter() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Laddar...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Landing />;
  }

  return (
    <HuntingModeProvider>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/nytt-vilt" component={AddHunt} />
        <Route path="/jaktminnen" component={HuntList} />
        <Route path="/jaktminnen/:id" component={HuntDetail} />
        <Route path="/vanner" component={Friends} />
        <Route path="/vanner/:userId" component={FriendTrophies} />
        <Route path="/inställningar" component={Settings} />
        <Route path="/admin" component={Admin} />
        <Route path="/jaktmarker" component={Properties} />
        <Route path="/skapa-jaktmark" component={CreateProperty} />
        <Route path="/jaktmark/:id" component={PropertyDetail} />
        <Route path="/jaktinbjudningar" component={HuntInvitations} />
        <Route path="/jaktinbjudningar/:invitationId/passfordelning" component={HuntPassAssignment} />
        <Route path="/mobile-hunt/:huntId" component={MobileHunt} />
        <Route path="/hunt-start" component={HuntStart} />
        <Route path="/statistik" component={Statistics} />
        <Route component={NotFound} />
      </Switch>
    </HuntingModeProvider>
  );
}

function App() {
  console.log('App component rendered');
  
  try {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <HuntingModeProvider>
            <div style={{ minHeight: '100vh' }}>
              <Router />
            </div>
            <Toaster />
          </HuntingModeProvider>
        </TooltipProvider>
      </QueryClientProvider>
    );
  } catch (error) {
    console.error('App component error:', error);
    return (
      <div style={{ color: 'red', padding: '20px' }}>
        <h1>App Error</h1>
        <p>{error instanceof Error ? error.message : 'Unknown error'}</p>
      </div>
    );
  }
}

export default App;
