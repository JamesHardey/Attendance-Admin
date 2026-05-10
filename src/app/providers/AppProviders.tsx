import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import React from "react";
import { Toaster, toast } from "react-hot-toast";

const handleError = (error: unknown) => {
  const message = error instanceof Error ? error.message : "An unexpected error occurred";
  toast.error(message);
};

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handleError,
  }),
  mutationCache: new MutationCache({
    onError: handleError,
  }),
  defaultOptions: {
    queries: { retry: 1, staleTime: 5_000 },
  },
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      {children}
    </QueryClientProvider>
  );
}
