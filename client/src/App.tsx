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
import NavigateToStandTest from "@/components/mobile/NavigateToStandTest";
import AdvancedDogTest from "@/pages/advanced-dog-test";
import DemoActiveHunt from "@/pages/demo-active-hunt";

// Mobile menu sub-pages
import NewPassForm from "@/pages/mobile/NewPassForm";
import HuntMemory from "@/pages/mobile/HuntMemory";
import OfflineMap from "@/pages/mobile/OfflineMap";
import AllowedWildlife from "@/pages/mobile/AllowedWildlife";
import ContactHuntLeader from "@/pages/mobile/ContactHuntLeader";
import HuntQRCode from "@/pages/mobile/HuntQRCode";
import HuntLeaderAdmin from "@/pages/mobile/HuntLeaderAdmin";
import OmHuntAi from "@/pages/mobile/OmHuntAi";
import VoiceRecognitionTest from "@/pages/mobile/VoiceRecognitionTest";
import HostedHuntInvitation from "@/pages/hosted-hunt-invitation";
import FullHuntInvitation from "@/pages/full-hunt-invitation";

function Router() {
  console.log('Router component rendered');
  
  return (
    <Switch>
      {/* Unauthenticated routes - no auth hook calls */}
      <Route path="/guest-access/:qrCode" component={GuestAccess} />
      <Route path="/jakt/:huntId/inbjudan" component={HostedHuntInvitation} />
      <Route path="/hosted-hunt-invitation/:huntId" component={HostedHuntInvitation} />
      <Route path="/jakt/:huntId/fullstandig" component={FullHuntInvitation} />
      <Route path="/mobile" component={NavigateToStandPage} />
      <Route path="/mobile-showcase" component={MobileShowcase} />
      <Route path="/hunt-navigation-test" component={HuntNavigationTest} />
      <Route path="/test-tracking">
        {() => <TestTracking huntId={25} userId="test-user-123" />}
      </Route>
      <Route path="/simple-mobile-test" component={SimpleMobileTest} />
      <Route path="/mapbox-test" component={MapboxTest} />
      <Route path="/mapbox-hunting-test" component={MapboxHuntingTest} />
      {/* Redirect navigate-to-stand to mobile app flow */}
      <Route path="/navigate-to-stand" component={MobileApp} />
      <Route path="/mobile-app" component={MobileApp} />
      <Route path="/advanced-dog-test" component={AdvancedDogTest} />
      <Route path="/demo-active-hunt" component={DemoActiveHunt} />
      
      {/* Mobile menu sub-pages - unauthenticated for direct mobile access */}
      <Route path="/mobile/new-pass" component={NewPassForm} />
      <Route path="/mobile/sök-pass" component={NewPassForm} />
      <Route path="/mobile/hunt-memory" component={HuntMemory} />
      <Route path="/mobile/offline-map" component={OfflineMap} />
      <Route path="/mobile/allowed-wildlife" component={AllowedWildlife} />
      <Route path="/mobile/hunt-qr-code" component={HuntQRCode} />
      <Route path="/mobile/hunt-leader-admin" component={HuntLeaderAdmin} />
      <Route path="/mobile/contact-hunt-leader" component={ContactHuntLeader} />
      <Route path="/mobile/om-huntai" component={OmHuntAi} />
      <Route path="/mobile/voice-test" component={VoiceRecognitionTest} />
      <Route path="/mobile/hunt/:huntId" component={MobileHunt} />
      
      {/* All other routes require authentication */}
      <Route component={AuthenticatedRouter} />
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
        <Route path="/add-hunt" component={AddHunt} />
        <Route path="/nytt-vilt" component={AddHunt} />
        <Route path="/jaktminnen" component={HuntList} />
        <Route path="/jaktminnen/:id" component={HuntDetail} />
        <Route path="/friends" component={Friends} />
        <Route path="/vanner" component={Friends} />
        <Route path="/friends/:userId" component={FriendTrophies} />
        <Route path="/vanner/:userId" component={FriendTrophies} />
        <Route path="/inställningar" component={Settings} />
        <Route path="/admin" component={Admin} />
        <Route path="/properties" component={Properties} />
        <Route path="/jaktmarker" component={Properties} />
        <Route path="/skapa-jaktmark" component={CreateProperty} />
        <Route path="/jaktmark/:id" component={PropertyDetail} />
        <Route path="/hunt-invitations" component={HuntInvitations} />
        <Route path="/jaktinbjudningar" component={HuntInvitations} />
        <Route path="/hunt-invitations/:invitationId/pass-assignment" component={HuntPassAssignment} />
        <Route path="/hunt-invitations/:invitationId/passfordelning" component={HuntPassAssignment} />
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
          <div style={{ minHeight: '100vh' }}>
            <Router />
          </div>
          <Toaster />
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
