import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  url: string,
  method: string = "GET",
  body?: any
): Promise<Response> {
  const options: RequestInit = {
    method,
    credentials: "include",
  };

  // Add mobile auth header if available
  const mobileAuthData = localStorage.getItem('mobile_auth_data');
  const baseHeaders: Record<string, string> = {};
  
  if (mobileAuthData) {
    try {
      const authData = JSON.parse(mobileAuthData);
      if (authData.id) {
        baseHeaders['x-mobile-auth-id'] = authData.id;
      }
    } catch (e) {
      // Invalid auth data, ignore
    }
  }

  if (body && method !== "GET") {
    // Handle FormData for file uploads
    if (body instanceof FormData) {
      options.body = body;
      options.headers = baseHeaders;
      // Don't set Content-Type for FormData - browser sets it automatically with boundary
    } else {
      options.headers = {
        "Content-Type": "application/json",
        ...baseHeaders
      };
      options.body = JSON.stringify(body);
    }
  } else if (method === "GET") {
    options.headers = {
      "Content-Type": "application/json",
      ...baseHeaders
    };
  }

  const res = await fetch(url, options);

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Add mobile auth header if available
    const mobileAuthData = localStorage.getItem('mobile_auth_data');
    const headers: Record<string, string> = {};
    
    if (mobileAuthData) {
      try {
        const authData = JSON.parse(mobileAuthData);
        if (authData.id) {
          headers['x-mobile-auth-id'] = authData.id;
        }
      } catch (e) {
        // Invalid auth data, ignore
      }
    }

    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
      headers
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
