import BrokenImageOutlinedIcon from '@mui/icons-material/BrokenImageOutlined';
import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { t } from '../../i18n';
import { fetchProtectedFileUrl, revokeObjectUrl } from '../api';

export interface ProtectedImageProps {
  src: string | null | undefined;
  alt: string;
  unavailableLabel?: string;
  height?: number | string;
  width?: number | string;
  borderRadius?: number;
}

/**
 * Loads `/api/v1/files/:filename` using the Authorization header as a blob object URL,
 * revoking it on unmount. Shows a graceful "Image no longer available" fallback when
 * missing or wiped by ephemeral server storage.
 */
export function ProtectedImage({
  src,
  alt,
  unavailableLabel,
  height = 180,
  width = '100%',
  borderRadius = 2,
}: ProtectedImageProps) {
  const resolvedUnavailableLabel = unavailableLabel ?? t('common.imageUnavailable');
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>(
    src ? 'loading' : 'unavailable',
  );

  useEffect(() => {
    if (!src) {
      setObjectUrl(null);
      setStatus('unavailable');
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setStatus('loading');

    fetchProtectedFileUrl(src)
      .then((url) => {
        if (cancelled) {
          revokeObjectUrl(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setObjectUrl(null);
          setStatus('unavailable');
        }
      });

    return () => {
      cancelled = true;
      revokeObjectUrl(createdUrl);
    };
  }, [src]);

  if (status === 'loading') {
    return <Skeleton variant="rectangular" width={width} height={height} sx={{ borderRadius }} />;
  }

  if (status !== 'ready' || !objectUrl) {
    return (
      <Box
        role="img"
        aria-label={resolvedUnavailableLabel}
        sx={{
          width,
          height,
          borderRadius,
          border: 1,
          borderColor: 'divider',
          bgcolor: 'action.hover',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 2,
        }}
      >
        <Stack spacing={0.75} alignItems="center" color="text.secondary">
          <BrokenImageOutlinedIcon />
          <Typography variant="caption" textAlign="center">
            {resolvedUnavailableLabel}
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={objectUrl}
      alt={alt}
      sx={{
        width,
        height,
        borderRadius,
        objectFit: 'cover',
        display: 'block',
        border: 1,
        borderColor: 'divider',
      }}
    />
  );
}
