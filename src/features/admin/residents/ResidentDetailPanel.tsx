import { Box, Button, Divider, Grid, Paper, Stack, Typography } from '@mui/material';
import { t, translateEnum } from '../../../i18n';
import type { AdminResidentItem } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime, formatPhone } from '../../../shared/format';
import { EmptyState, NotAvailable, ProtectedImage, StatusChip } from '../../../shared/ui';
import { ACTIVE_STATUS, formatResidentUnit, PENDING_ACTIVATION_STATUS } from './residentsQuery';

export interface ResidentDetailPanelProps {
  resident: AdminResidentItem | null;
  mutating: boolean;
  onRequestVerify: (resident: AdminResidentItem) => void;
  onRequestReject: (resident: AdminResidentItem) => void;
  onRequestSuspend: (resident: AdminResidentItem) => void;
  onRequestResetPassword: (resident: AdminResidentItem) => void;
}

interface DetailFieldProps {
  label: string;
  value: string;
}

function DetailField({ label, value }: DetailFieldProps) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500}>
        {value}
      </Typography>
    </Box>
  );
}

export function ResidentDetailPanel({
  resident,
  mutating,
  onRequestVerify,
  onRequestReject,
  onRequestSuspend,
  onRequestResetPassword,
}: ResidentDetailPanelProps) {
  if (!resident) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.residents.selectPromptTitle')}
          description={t('pages.residents.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const canVerifyOrReject = isCapabilityEnabled('residentsVerify');
  const canShowPhotos = isCapabilityEnabled('residentIdPhotos');
  const canSuspend = isCapabilityEnabled('residentSuspend');
  const canResetPassword = isCapabilityEnabled('residentResetPassword');
  const isPending = resident.status === PENDING_ACTIVATION_STATUS;
  const isActive = resident.status === ACTIVE_STATUS;

  const resetPasswordButton = (
    <Button
      variant="outlined"
      color="primary"
      data-testid="resident-reset-password-button"
      disabled={mutating || !canResetPassword}
      onClick={() => onRequestResetPassword(resident)}
      fullWidth
    >
      {t('pages.residents.resetPasswordButton')}
    </Button>
  );

  const verifyButton = (
    <Button
      variant="contained"
      color="primary"
      disabled={mutating || !canVerifyOrReject}
      onClick={() => onRequestVerify(resident)}
      fullWidth
    >
      {t('pages.residents.verifyButton')}
    </Button>
  );

  const rejectButton = (
    <Button
      variant="outlined"
      color="error"
      disabled={mutating || !canVerifyOrReject}
      onClick={() => onRequestReject(resident)}
      fullWidth
    >
      {t('pages.residents.rejectButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.residents.detailTitle')}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.residents.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700} noWrap>
              {resident.fullName}
            </Typography>
          </Box>
          <StatusChip
            status={resident.status}
            label={translateEnum('UserStatus', resident.status)}
          />
        </Stack>

        <Divider />

        <Stack spacing={1.5}>
          <DetailField
            label={t('pages.residents.phoneLabel')}
            value={formatPhone(resident.phoneNumber)}
          />
          <DetailField
            label={t('pages.residents.unitFieldLabel')}
            value={formatResidentUnit(resident.unit)}
          />
          <DetailField
            label={t('pages.residents.idReferenceLabel')}
            value={resident.faydaIdMasked ?? '—'}
          />
          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
              {t('pages.residents.statusLabel')}
            </Typography>
            <StatusChip
              status={resident.status}
              label={translateEnum('UserStatus', resident.status)}
            />
          </Box>
          <DetailField
            label={t('pages.residents.joinedLabel')}
            value={formatDateTime(resident.createdAt)}
          />
          {resident.verifiedAt ? (
            <DetailField
              label={t('pages.residents.verifiedLabel')}
              value={formatDateTime(resident.verifiedAt)}
            />
          ) : null}
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.residents.idPhotosTitle')}
          </Typography>
          {canShowPhotos ? (
            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  sx={{ mb: 0.5 }}
                >
                  {t('pages.residents.frontIdLabel')}
                </Typography>
                <ProtectedImage
                  src={resident.frontIdUrl}
                  alt={t('pages.residents.frontIdAlt')}
                  height={160}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  sx={{ mb: 0.5 }}
                >
                  {t('pages.residents.backIdLabel')}
                </Typography>
                <ProtectedImage
                  src={resident.backIdUrl}
                  alt={t('pages.residents.backIdAlt')}
                  height={160}
                />
              </Grid>
            </Grid>
          ) : (
            <NotAvailable
              title={t('pages.residents.idPhotosTitle')}
              reason={t('common.notAvailableYet')}
            />
          )}
        </Stack>

        {isPending ? (
          <>
            <Divider />
            <Stack direction="row" spacing={1.5}>
              {canVerifyOrReject ? (
                verifyButton
              ) : (
                <NotAvailable reason={t('common.notAvailableYet')}>{verifyButton}</NotAvailable>
              )}
              {canVerifyOrReject ? (
                rejectButton
              ) : (
                <NotAvailable reason={t('common.notAvailableYet')}>{rejectButton}</NotAvailable>
              )}
            </Stack>
          </>
        ) : null}

        {isActive ? (
          <>
            <Divider />
            <Stack spacing={1.25}>
              {canResetPassword ? (
                resetPasswordButton
              ) : (
                <NotAvailable reason={t('common.notAvailableYet')}>
                  {resetPasswordButton}
                </NotAvailable>
              )}
              {(() => {
                const suspendButton = (
                  <Button
                    variant="outlined"
                    color="error"
                    data-testid="resident-suspend-button"
                    disabled={!canSuspend || mutating}
                    onClick={() => onRequestSuspend(resident)}
                    fullWidth
                  >
                    {t('pages.residents.suspendButton')}
                  </Button>
                );
                return canSuspend ? (
                  suspendButton
                ) : (
                  <NotAvailable reason={t('common.notAvailableYet')}>{suspendButton}</NotAvailable>
                );
              })()}
            </Stack>
          </>
        ) : null}
      </Stack>
    </Paper>
  );
}
