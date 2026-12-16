import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { Alert, AlertTitle, Button, Stack } from '@mui/material';
import { t } from '../../i18n';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({ title, message, onRetry, retryLabel }: ErrorStateProps) {
  return (
    <Alert
      severity="error"
      icon={<ErrorOutlineIcon />}
      action={
        onRetry ? (
          <Button color="inherit" size="small" variant="outlined" onClick={onRetry}>
            {retryLabel ?? t('common.retry')}
          </Button>
        ) : undefined
      }
      sx={{ borderRadius: 2 }}
    >
      <Stack spacing={0.25}>
        {title ? <AlertTitle>{title}</AlertTitle> : null}
        <span>{message}</span>
      </Stack>
    </Alert>
  );
}
