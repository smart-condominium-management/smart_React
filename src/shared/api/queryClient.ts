import { focusManager, QueryClient } from '@tanstack/react-query';

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  focusManager.setEventListener((handleFocus) => {
    const onFocusOrVisibility = () => {
      handleFocus();
    };
    window.addEventListener('visibilitychange', onFocusOrVisibility, false);
    window.addEventListener('focus', onFocusOrVisibility, false);
    return () => {
      window.removeEventListener('visibilitychange', onFocusOrVisibility);
      window.removeEventListener('focus', onFocusOrVisibility);
    };
  });
}

export const appQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});
