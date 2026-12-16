import { Box, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { t } from '../i18n';
import { EmptyState } from '../shared/ui';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: 'background.default',
      }}
    >
      <EmptyState
        title={t('auth.notFoundTitle')}
        description={t('auth.notFoundDescription')}
        action={
          <Button variant="contained" onClick={() => navigate('/dashboard')}>
            {t('common.backToDashboard')}
          </Button>
        }
      />
    </Box>
  );
}
