import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: 3, // Retry auth failures
    staleTime: 30000, // Cache for 30 seconds
    refetchOnWindowFocus: true, // Refetch when window gains focus
  });

  // console.log('useAuth - user:', user, 'isLoading:', isLoading, 'error:', error); // Disabled to reduce console spam

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
