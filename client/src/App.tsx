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
      <Route path="/" component={AuthenticatedRouter} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedRouter() {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Huntbase Development Routes</h1>
      <p><a href="/mobile" style={{ color: '#ff6b35', fontWeight: 'bold' }}>🎯 Huntbase Mobile App</a></p>
      <p><a href="/test-tracking" style={{ color: '#059669', fontWeight: 'bold' }}>🗺️ Test Tracking (Full Interface)</a></p>
      <p><a href="/simple-mobile-test" style={{ color: '#22c55e', fontWeight: 'bold' }}>📱 Simple Mobile Test</a></p>
      <p><a href="/hunt-navigation-test">Hunt Navigation Test</a></p>
      <p><a href="/mobile-showcase">Mobile Showcase</a></p>
      <p style={{ marginTop: '20px', fontSize: '14px', color: '#666' }}>
        Mobile hunting interface with GPS tracking and HTTP polling
      </p>
    </div>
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
