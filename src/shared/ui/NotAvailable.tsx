import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Alert, AlertTitle, Box, Tooltip } from '@mui/material';
import type { ReactElement } from 'react';
import { t } from '../../i18n';

export interface NotAvailableProps {
  reason?: string;
  title?: string;
  children?: ReactElement;
}

/**
 * Displays a disabled control with a keyboard-focusable "Not available yet" tooltip
 * when `children` is provided, or a standalone not-available panel when omitted.
 */
export function NotAvailable({ reason, title, children }: NotAvailableProps) {
  const resolvedReason = reason ?? t('common.notAvailableYet');
  const resolvedTitle = title ?? t('common.notAvailableYet');

  if (children) {
    return (
      <Tooltip title={resolvedReason} arrow>
        <Box
          component="span"
          tabIndex={0}
          aria-label={resolvedReason}
          sx={{
            display: 'inline-flex',
            cursor: 'not-allowed',
            '&:focus-visible': {
              outline: '2px solid',
              outlineColor: 'primary.main',
              outlineOffset: 2,
              borderRadius: 1,
            },
          }}
        >
          {children}
        </Box>
      </Tooltip>
    );
  }

  return (
    <Tooltip title={resolvedReason} arrow>
      <Alert severity="info" icon={<InfoOutlinedIcon />} sx={{ borderRadius: 2 }}>
        <AlertTitle>{resolvedTitle}</AlertTitle>
        {resolvedReason}
      </Alert>
    </Tooltip>
  );
}
