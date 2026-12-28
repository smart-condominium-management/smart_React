import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { t, translateEnum } from '../../i18n';
import { LanguageSwitcher, NotAvailable, PageHeader } from '../../shared/ui';
import { useAuth } from '../auth/useAuth';
import { SUPER_ADMIN_ROLE } from '../auth/authService';

/**
 * Out-of-scope placeholder for Super Admin routes (Part A Rule 8).
 * Protected by RequireSuperAdmin route guard in src/app/router.tsx.
 */
export function SuperPlaceholderPage() {
  const navigate = useNavigate();
  const { user, isCondoAdmin, logout } = useAuth();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', p: { xs: 2, sm: 4 } }}>
      <Box sx={{ maxWidth: 720, mx: 'auto' }}>
        <PageHeader
          title={t('auth.superTitle')}
          actions={
            <Stack direction="row" spacing={1} alignItems="center">
              <LanguageSwitcher />
              {user ? (
                <>
                  <Typography variant="body2" fontWeight={500}>
                    {user.fullName}
                  </Typography>
                  <Chip
                    size="small"
                    color="primary"
                    variant="outlined"
                    label={translateEnum('Role', SUPER_ADMIN_ROLE)}
                  />
                </>
              ) : null}
            </Stack>
          }
        />
        <Stack spacing={2} alignItems="flex-start">
          <NotAvailable title={t('auth.superTitle')} reason={t('auth.superDescription')} />
          <Stack direction="row" spacing={1.5}>
            {isCondoAdmin ? (
              <Button variant="contained" onClick={() => navigate('/dashboard')}>
                {t('header.switchToAdmin')}
              </Button>
            ) : null}
            <Button variant="outlined" color="error" onClick={() => void logout()}>
              {t('header.signOut')}
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}
