import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";

// Import only essential pages
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Properties from "@/pages/properties";
import CreateProperty from "@/pages/create-property";
import PropertyDetail from "@/pages/property-detail";
import HuntInvitations from "@/pages/hunt-invitations";

function SafeRouter() {
  const { isAuthenticated, isLoading } = useAuth();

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
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/jaktmark" component={Properties} />
      <Route path="/skapa-jaktmark" component={CreateProperty} />
      <Route path="/jaktmark/:id" component={PropertyDetail} />
      <Route path="/jaktinbjudningar" component={HuntInvitations} />
      <Route component={NotFound} />
    </Switch>
  );
}

function SafeApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div style={{ minHeight: '100vh' }}>
          <SafeRouter />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default SafeApp;