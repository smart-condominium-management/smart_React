import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import {
  Alert,
  Box,
  Button,
  Divider,
  Grid,
  LinearProgress,
  Pagination,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { t, translateEnum } from '../../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  type AdminEqubItem,
  type DrawEqubWinnerResponse,
  type EqubJoinRequestItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime, formatMoney, formatPhone } from '../../../shared/format';
import { EmptyState, ErrorState, LoadingState, NotAvailable, StatusChip } from '../../../shared/ui';
import { computeEqubProgress } from './equbQuery';

export interface EqubDetailPanelProps {
  equb: AdminEqubItem | null;
  latestDraw: DrawEqubWinnerResponse | null;
  joinRequests: readonly EqubJoinRequestItem[];
  joinRequestsLoading: boolean;
  joinRequestsError: ApiError | null;
  joinRequestsPage: number;
  joinRequestsTotalPages: number;
  onJoinRequestsPageChange: (page: number) => void;
  onRetryJoinRequests: () => void;
  approvingMemberId: string | null;
  drawing: boolean;
  closing: boolean;
  onApproveMember: (memberId: string) => void;
  onRequestDraw: () => void;
  onRequestEndEqub: () => void;
}

interface StatCellProps {
  label: string;
  value: string;
}

function StatCell({ label, value }: StatCellProps) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600}>
        {value}
      </Typography>
    </Box>
  );
}

export function EqubDetailPanel({
  equb,
  latestDraw,
  joinRequests,
  joinRequestsLoading,
  joinRequestsError,
  joinRequestsPage,
  joinRequestsTotalPages,
  onJoinRequestsPageChange,
  onRetryJoinRequests,
  approvingMemberId,
  drawing,
  closing,
  onApproveMember,
  onRequestDraw,
  onRequestEndEqub,
}: EqubDetailPanelProps) {
  if (!equb) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.equb.selectPromptTitle')}
          description={t('pages.equb.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const canDraw = isCapabilityEnabled('equbDraw');
  const canClose = isCapabilityEnabled('equbClose');
  const canListJoinRequests = isCapabilityEnabled('equbJoinRequestList');
  const canApproveJoinRequest = isCapabilityEnabled('equbJoinRequestApprove');

  const isMutating = Boolean(approvingMemberId) || drawing || closing;
  const isActive = equb.status === 'ACTIVE';
  const isEnded = equb.status === 'COMPLETED' || equb.status === 'CANCELLED';
  const progress = computeEqubProgress(equb);

  const drawButton = (
    <Button
      variant="contained"
      startIcon={<EmojiEventsOutlinedIcon fontSize="small" />}
      disabled={isMutating || !canDraw || !isActive}
      onClick={onRequestDraw}
      fullWidth
    >
      {drawing ? t('pages.equb.drawingButton') : t('pages.equb.drawButton')}
    </Button>
  );

  const endButton = (
    <Button
      variant="outlined"
      color="error"
      startIcon={<StopCircleOutlinedIcon fontSize="small" />}
      disabled={isMutating || !canClose || isEnded}
      onClick={onRequestEndEqub}
      fullWidth
    >
      {closing ? t('pages.equb.endingButton') : t('pages.equb.endButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.equb.detailTitle')}
    >
      <Stack spacing={2.25}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.equb.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {equb.name}
            </Typography>
          </Box>
          <StatusChip status={equb.status} label={translateEnum('EqubStatus', equb.status)} />
        </Stack>

        <Grid container spacing={1.5}>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.equb.contributionLabel')}
              value={formatMoney(equb.contributionAmount)}
            />
          </Grid>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.equb.cycleDaysLabel')}
              value={t('pages.equb.cycleDaysValue', { days: equb.cycleDays })}
            />
          </Grid>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.equb.membersLabel')}
              value={t('pages.equb.membersFraction', {
                current: equb.memberCount,
                max: equb.maxMembers,
              })}
            />
          </Grid>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.equb.currentRoundLabel')}
              value={t('pages.equb.roundFraction', {
                current: equb.currentRound,
                max: equb.maxMembers,
              })}
            />
          </Grid>
        </Grid>

        <Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 0.75 }}
          >
            <Typography variant="caption" color="text.secondary">
              {t('pages.equb.progressTitle')}
            </Typography>
            <Typography variant="caption" fontWeight={600}>
              {t('pages.equb.progressSummary', {
                drawn: progress.drawnRounds,
                total: progress.totalRounds,
              })}
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={progress.percent}
            sx={{ height: 8, borderRadius: 4 }}
          />
        </Box>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1.25}>
            {canDraw ? (
              drawButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{drawButton}</NotAvailable>
            )}
            {canClose ? (
              endButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{endButton}</NotAvailable>
            )}
          </Stack>
          {!isActive && !isEnded ? (
            <Typography variant="caption" color="text.secondary">
              {t('pages.equb.drawInactiveHint')}
            </Typography>
          ) : null}
        </Stack>

        <Divider />

        <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2, bgcolor: 'background.default' }}>
          <Stack spacing={1.25}>
            <Typography variant="subtitle2" fontWeight={600}>
              {t('pages.equb.latestDrawTitle')}
            </Typography>
            {latestDraw ? (
              <Stack spacing={1}>
                <Grid container spacing={1.25}>
                  <Grid item xs={6}>
                    <StatCell
                      label={t('pages.equb.winnerRoundLabel')}
                      value={String(latestDraw.roundNo)}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <StatCell
                      label={t('pages.equb.payoutAmountLabel')}
                      value={formatMoney(latestDraw.payoutAmount)}
                    />
                  </Grid>
                </Grid>
                <StatCell label={t('pages.equb.winnerNameLabel')} value={latestDraw.winnerName} />
                <StatCell label={t('pages.equb.winnerIdLabel')} value={latestDraw.winnerId} />
                <Typography variant="body2" color="text.secondary">
                  {latestDraw.message}
                </Typography>
              </Stack>
            ) : (
              <Typography variant="body2" color="text.secondary">
                {t('pages.equb.latestDrawEmpty')}
              </Typography>
            )}
            <Alert severity="info" variant="outlined" sx={{ py: 0.5 }}>
              <Typography variant="caption">{t('pages.equb.latestDrawHistoryNote')}</Typography>
            </Alert>
          </Stack>
        </Paper>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.equb.joinRequestsTitle')}
          </Typography>

          {!canListJoinRequests ? (
            <NotAvailable
              title={t('pages.equb.joinRequestsTitle')}
              reason={t('common.notAvailableYet')}
            />
          ) : joinRequestsLoading ? (
            <LoadingState />
          ) : joinRequestsError ? (
            <ErrorState
              message={t(getErrorMessageKey(joinRequestsError.code))}
              onRetry={onRetryJoinRequests}
              retryLabel={t('common.retry')}
            />
          ) : joinRequests.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('pages.equb.joinRequestsEmpty')}
            </Typography>
          ) : (
            <Stack spacing={1}>
              {joinRequests.map((req) => {
                const isApprovingThis = approvingMemberId === req.id;
                const approveBtn = (
                  <Button
                    variant="contained"
                    size="small"
                    disabled={isMutating || !canApproveJoinRequest}
                    onClick={() => onApproveMember(req.id)}
                    sx={{ flexShrink: 0 }}
                  >
                    {isApprovingThis
                      ? t('pages.equb.approvingMemberButton')
                      : t('pages.equb.approveMemberButton')}
                  </Button>
                );

                return (
                  <Paper
                    key={req.id}
                    variant="outlined"
                    sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'background.default' }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1.25}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {req.user.fullName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" noWrap>
                          {formatPhone(req.user.phoneNumber)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" noWrap>
                          {formatDateTime(req.requestedAt)}
                        </Typography>
                      </Box>
                      {canApproveJoinRequest ? (
                        approveBtn
                      ) : (
                        <NotAvailable reason={t('common.notAvailableYet')}>
                          {approveBtn}
                        </NotAvailable>
                      )}
                    </Stack>
                  </Paper>
                );
              })}

              {joinRequestsTotalPages > 1 ? (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 0.5 }}>
                  <Pagination
                    size="small"
                    page={joinRequestsPage}
                    count={joinRequestsTotalPages}
                    onChange={(_e, nextPage) => onJoinRequestsPageChange(nextPage)}
                    color="primary"
                  />
                </Box>
              ) : null}
            </Stack>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
