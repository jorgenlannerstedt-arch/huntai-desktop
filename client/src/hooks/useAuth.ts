import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: 3, // Retry auth failures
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
