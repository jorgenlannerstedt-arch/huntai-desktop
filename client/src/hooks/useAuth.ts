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

  const { data: dbUser, isLoading: dbLoading } = useQuery<User>({
    queryKey: ["/api/auth/user", firebaseUser?.uid],
    queryFn: async () => {
      if (!token) throw new Error("No token");
      
      const response = await fetch("/api/auth/user", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error("Failed to fetch user");
      }
      
      return response.json();
    },
    enabled: !!firebaseUser && !!token,
    retry: 1,
  });

  return {
    user: dbUser,
    firebaseUser,
    token,
    isLoading: firebaseLoading || dbLoading,
    isAuthenticated: !!firebaseUser && !!dbUser,
  };
}
