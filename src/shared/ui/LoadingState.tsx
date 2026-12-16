import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { t } from '../../i18n';
import { getServerWaking, subscribeServerWaking } from '../api';

export interface LoadingStateProps {
  message?: string;
  wakingMessage?: string;
}

export function LoadingState({ message, wakingMessage }: LoadingStateProps) {
  const [isWaking, setIsWaking] = useState<boolean>(() => getServerWaking());

  useEffect(() => subscribeServerWaking(setIsWaking), []);

  const displayMessage = isWaking
    ? (wakingMessage ?? t('common.wakingServer'))
    : (message ?? t('common.loading'));

  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        py: 6,
        px: 2,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Stack spacing={1.5} alignItems="center">
        <CircularProgress size={32} />
        <Typography variant="body2" color="text.secondary">
          {displayMessage}
        </Typography>
      </Stack>
    </Box>
  );
}
