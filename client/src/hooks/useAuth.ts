import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: (failureCount, error: any) => {
      // Don't retry 401 errors (not authenticated) - fail fast
      if (error?.status === 401 || error?.message?.includes('Unauthorized')) {
        return false;
      }
      // Only retry network errors up to 2 times
      return failureCount < 2;
    },
    staleTime: 30000, // Cache for 30 seconds
    refetchOnWindowFocus: true, // Refetch when window gains focus
  });

  console.log('useAuth - user:', user, 'isLoading:', isLoading, 'error:', error);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
