import { QueryClient } from '@tanstack/react-query';

export const queryClientInstance = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			retry: 1,
			staleTime: 1000 * 60 * 5,   // 5 minutes — avoid redundant network calls
			gcTime: 1000 * 60 * 10,      // 10 minutes — keep unused data in cache
		},
	},
});
