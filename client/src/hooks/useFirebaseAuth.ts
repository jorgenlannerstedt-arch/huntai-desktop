import { useState, useEffect } from "react";
import { onAuthChange, auth } from "../../../firebase";
import type { User } from "firebase/auth";

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      console.log('🔥 Firebase auth state changed:', firebaseUser ? `User: ${firebaseUser.email}` : 'No user');
      setUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          console.log('🔑 Getting Firebase ID token...');
          const idToken = await firebaseUser.getIdToken();
          console.log('✅ Token received, length:', idToken.length);
          setToken(idToken);
        } catch (error) {
          console.error("❌ Error getting token:", error);
          setToken(null);
        }
      } else {
        setToken(null);
      }
      
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
  };
}