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
import MobileShowcase from "@/pages/mobile-showcase";

function Router() {
  console.log('Router component rendered');
  
  // Skip authentication check for /mobile route
  return (
    <Switch>
      <Route path="/guest-access/:qrCode" component={GuestAccess} />
      <Route path="/mobile" component={MobileAppSimple} />
      <Route path="/mobile-showcase" component={MobileShowcase} />
      <Route path="/" component={AuthenticatedRouter} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedRouter() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading || !isAuthenticated) {
    return <Landing />;
  }

  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/add-hunt" component={AddHunt} />
      <Route path="/hunts/species/:species" component={HuntList} />
      <Route path="/hunt/:id" component={HuntDetail} />
      <Route path="/friends" component={Friends} />
      <Route path="/friend/:friendId/trophies" component={FriendTrophies} />

      <Route path="/properties" component={Properties} />
      <Route path="/create-property" component={CreateProperty} />
      <Route path="/property/:id" component={PropertyDetail} />
      <Route path="/hunt-invitations" component={HuntInvitations} />
      <Route path="/hunt-pass-assignment/:id" component={HuntPassAssignment} />
      <Route path="/mobile-hunt/:huntId" component={MobileHunt} />
      <Route path="/hunt-start" component={HuntStart} />
      <Route path="/statistics" component={Statistics} />

      <Route path="/settings" component={Settings} />
      <Route path="/admin" component={Admin} />
    </Switch>
  );
}

function App() {
  console.log('App component rendered');
  
  try {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <HuntingModeProvider>
            <div className="min-h-screen">
              <Toaster />
              <Router />
            </div>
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
