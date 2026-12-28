import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { LanguageProvider } from '../i18n';
import { appQueryClient } from '../shared/api';
import { ToastProvider } from '../shared/ui';
import { ThemeModeProvider } from '../theme';
import { AppRoutes } from './router';

export function App() {
  return (
    <QueryClientProvider client={appQueryClient}>
      <LanguageProvider>
        <ThemeModeProvider>
          <ToastProvider>
            <BrowserRouter>
              <AuthProvider>
                <AppRoutes />
              </AuthProvider>
            </BrowserRouter>
          </ToastProvider>
        </ThemeModeProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
