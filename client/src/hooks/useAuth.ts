import { useFirebaseAuth } from "./useFirebaseAuth";
import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  isAdmin?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function useAuth() {
  const { user: firebaseUser, token, isLoading: firebaseLoading } = useFirebaseAuth();

  const { data: dbUser, isLoading: dbLoading, error } = useQuery<User>({
    queryKey: ["/api/auth/user", firebaseUser?.uid],
    queryFn: async () => {
      console.log('📡 Making API request to /api/auth/user');
      console.log('🔑 Token available:', !!token, 'Length:', token?.length);
      
      if (!token) {
        console.log('❌ No token available for API request');
        throw new Error("No token");
      }
      
      const response = await fetch("/api/auth/user", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      console.log('📡 API response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.log('❌ API error response:', errorText);
        throw new Error(`Failed to fetch user: ${response.status} ${errorText}`);
      }
      
      const userData = await response.json();
      console.log('✅ User data received:', userData.email);
      return userData;
    },
    enabled: !!firebaseUser && !!token,
    retry: 1,
    refetchInterval: false, // Prevent constant retries
    refetchOnWindowFocus: false, // Prevent refetch on focus
  });

  // Log any query errors
  if (error) {
    console.log('🚨 useAuth query error:', error);
  }

  return {
    user: dbUser,
    firebaseUser,
    token,
    isLoading: firebaseLoading || dbLoading,
    isAuthenticated: !!firebaseUser && !!dbUser,
  };
}
