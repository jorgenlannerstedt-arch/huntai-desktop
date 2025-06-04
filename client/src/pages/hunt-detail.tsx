import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Hunt } from "@shared/schema";

export default function HuntDetail() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const { id } = useParams<{ id: string }>();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: hunt, isLoading: isHuntLoading } = useQuery<Hunt>({
    queryKey: ["/api/hunts", id],
    enabled: isAuthenticated && !!id,
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-sage">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            className="text-hunter hover:text-forest flex items-center mb-4"
            onClick={() => window.history.back()}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Hunt List
          </Button>
          <h1 className="text-3xl font-bold text-charcoal mb-2">
            Hunt Details - {hunt ? new Date(hunt.huntDate).toLocaleDateString() : 'Loading...'}
          </h1>
        </div>
        
        {isHuntLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-32 mb-4" />
                <div className="space-y-4">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="grid grid-cols-2 gap-4">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-24 mb-4" />
                <Skeleton className="w-full h-64 rounded-lg" />
              </CardContent>
            </Card>
          </div>
        ) : hunt ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Hunt Information */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-bold text-xl text-charcoal mb-4">Hunt Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Date</p>
                    <p className="text-charcoal">
                      {new Date(hunt.huntDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Species</p>
                    <p className="text-charcoal capitalize">{hunt.species}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-sm text-gray-500 font-medium">Location</p>
                    <p className="text-charcoal">{hunt.location}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Distance</p>
                    <p className="text-charcoal">
                      {hunt.shootingDistance ? `${hunt.shootingDistance} yards` : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Shots Fired</p>
                    <p className="text-charcoal">{hunt.shotsFired || 1}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Hit Location</p>
                    <p className="text-charcoal">{hunt.hitLocation || 'Not recorded'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Weapon</p>
                    <p className="text-charcoal">{hunt.weapon || 'Not recorded'}</p>
                  </div>
                </div>
                {hunt.notes && (
                  <div className="mt-6">
                    <p className="text-sm text-gray-500 font-medium mb-2">Notes</p>
                    <p className="text-charcoal">{hunt.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Map Location */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-bold text-xl text-charcoal mb-4">Location</h3>
                {/* Placeholder for map - forest landscape representing hunting location */}
                <img 
                  src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=400" 
                  alt="Hunt location map placeholder" 
                  className="w-full h-64 object-cover rounded-lg"
                />
                <p className="text-sm text-gray-500 mt-2">
                  <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                  </svg>
                  Interactive map integration would be implemented here
                </p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Hunt not found</h3>
            <p className="text-gray-500">The hunt you're looking for doesn't exist or you don't have access to it.</p>
          </div>
        )}
      </main>
    </div>
  );
}
