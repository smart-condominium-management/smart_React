import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  Pagination,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { type SyntheticEvent } from 'react';
import { t, translateEnum } from '../../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  type AdminIddirItem,
  type IddirClaimItem,
  type IddirJoinRequestItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime, formatMoney, formatPhone } from '../../../shared/format';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NotAvailable,
  ProtectedImage,
  StatusChip,
} from '../../../shared/ui';
import type { IddirClaimsTab } from './iddirQuery';

export interface IddirDetailPanelProps {
  iddir: AdminIddirItem | null;
  joinRequests: readonly IddirJoinRequestItem[];
  joinRequestsLoading: boolean;
  joinRequestsError: ApiError | null;
  joinRequestsPage: number;
  joinRequestsTotalPages: number;
  onJoinRequestsPageChange: (page: number) => void;
  onRetryJoinRequests: () => void;
  claimsTab: IddirClaimsTab;
  onClaimsTabChange: (tab: IddirClaimsTab) => void;
  claims: readonly IddirClaimItem[];
  claimsLoading: boolean;
  claimsError: ApiError | null;
  claimsPage: number;
  claimsTotalPages: number;
  onClaimsPageChange: (page: number) => void;
  onRetryClaims: () => void;
  approvingMemberId: string | null;
  mutatingClaim: boolean;
  onApproveMember: (memberId: string) => void;
  onOpenGenerateDues: () => void;
  onRequestApproveClaim: (claim: IddirClaimItem) => void;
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

export function IddirDetailPanel({
  iddir,
  joinRequests,
  joinRequestsLoading,
  joinRequestsError,
  joinRequestsPage,
  joinRequestsTotalPages,
  onJoinRequestsPageChange,
  onRetryJoinRequests,
  claimsTab,
  onClaimsTabChange,
  claims,
  claimsLoading,
  claimsError,
  claimsPage,
  claimsTotalPages,
  onClaimsPageChange,
  onRetryClaims,
  approvingMemberId,
  mutatingClaim,
  onApproveMember,
  onOpenGenerateDues,
  onRequestApproveClaim,
}: IddirDetailPanelProps) {
  if (!iddir) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.iddir.selectPromptTitle')}
          description={t('pages.iddir.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const canGenerateDues = isCapabilityEnabled('iddirGenerateDues');
  const canListJoinRequests = isCapabilityEnabled('iddirPendingJoinList');
  const canApproveMember = isCapabilityEnabled('iddirMemberApprove');
  const canListClaims = isCapabilityEnabled('iddirClaimsList');
  const canApproveClaim = isCapabilityEnabled('iddirClaimApprove');
  const canRejectClaim = isCapabilityEnabled('iddirClaimReject');
  const canMarkPaid = isCapabilityEnabled('iddirMarkPaid');

  const isAnyMutating = Boolean(approvingMemberId) || mutatingClaim;

  const generateDuesButton = (
    <Button
      variant="contained"
      startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}
      disabled={!canGenerateDues || isAnyMutating}
      onClick={onOpenGenerateDues}
      fullWidth
    >
      {t('pages.iddir.generateDuesButton')}
    </Button>
  );

  const handleClaimsTabChange = (_event: SyntheticEvent, nextTab: IddirClaimsTab) => {
    onClaimsTabChange(nextTab);
  };

  const filteredClaims = claims.filter((claim) => claim.status === claimsTab);

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.iddir.detailTitle')}
    >
      <Stack spacing={2.25}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.iddir.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {iddir.name}
            </Typography>
            {iddir.description ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {iddir.description}
              </Typography>
            ) : null}
          </Box>
          <StatusChip status={iddir.status} label={translateEnum('IddirStatus', iddir.status)} />
        </Stack>

        <Grid container spacing={1.5}>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.iddir.monthlyDueLabel')}
              value={formatMoney(iddir.monthlyContribution)}
            />
          </Grid>
          <Grid item xs={6}>
            <StatCell label={t('pages.iddir.membersLabel')} value={String(iddir._count.members)} />
          </Grid>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.iddir.startedLabel')}
              value={formatDateTime(iddir.startedAt ?? iddir.createdAt)}
            />
          </Grid>
          <Grid item xs={6}>
            <StatCell
              label={t('pages.iddir.leaderLabel')}
              value={
                iddir.leaderId
                  ? t('pages.iddir.leaderAssigned', { id: iddir.leaderId.slice(0, 8) })
                  : t('pages.iddir.leaderNone')
              }
            />
          </Grid>
        </Grid>

        <Box>
          {canGenerateDues ? (
            generateDuesButton
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{generateDuesButton}</NotAvailable>
          )}
        </Box>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.iddir.joinRequestsTitle')}
          </Typography>

          {!canListJoinRequests ? (
            <NotAvailable
              title={t('pages.iddir.joinRequestsTitle')}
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
              {t('pages.iddir.joinRequestsEmpty')}
            </Typography>
          ) : (
            <Stack spacing={1}>
              {joinRequests.map((req) => {
                const isApprovingThis = approvingMemberId === req.id;
                const approveBtn = (
                  <Button
                    variant="contained"
                    size="small"
                    disabled={isAnyMutating || !canApproveMember}
                    onClick={() => onApproveMember(req.id)}
                    sx={{ flexShrink: 0 }}
                  >
                    {isApprovingThis
                      ? t('pages.iddir.approvingMemberButton')
                      : t('pages.iddir.approveMemberButton')}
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
                      {canApproveMember ? (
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

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.iddir.claimsTitle')}
          </Typography>

          <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
            <Tabs
              value={claimsTab}
              onChange={handleClaimsTabChange}
              aria-label={t('pages.iddir.claimsTabsAriaLabel')}
              variant="fullWidth"
            >
              <Tab value="SUBMITTED" label={t('pages.iddir.claimsTabs.submitted')} />
              <Tab value="PAID" label={t('pages.iddir.claimsTabs.paid')} />
            </Tabs>
          </Paper>

          {!canListClaims ? (
            <NotAvailable
              title={t('pages.iddir.claimsTitle')}
              reason={t('common.notAvailableYet')}
            />
          ) : claimsLoading ? (
            <LoadingState />
          ) : claimsError ? (
            <ErrorState
              message={t(getErrorMessageKey(claimsError.code))}
              onRetry={onRetryClaims}
              retryLabel={t('common.retry')}
            />
          ) : filteredClaims.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {claimsTab === 'SUBMITTED'
                ? t('pages.iddir.claimsEmptySubmitted')
                : t('pages.iddir.claimsEmptyPaid')}
            </Typography>
          ) : (
            <Stack spacing={1.25}>
              {filteredClaims.map((claim) => {
                const approveClaimBtn = (
                  <Button
                    variant="contained"
                    size="small"
                    disabled={isAnyMutating || !canApproveClaim}
                    onClick={() => onRequestApproveClaim(claim)}
                  >
                    {t('pages.iddir.claimApproveButton')}
                  </Button>
                );

                const rejectClaimBtn = (
                  <Button variant="outlined" color="error" size="small" disabled={!canRejectClaim}>
                    {t('pages.iddir.claimRejectButton')}
                  </Button>
                );

                const markPaidBtn = (
                  <Button variant="outlined" size="small" disabled={!canMarkPaid}>
                    {t('pages.iddir.claimMarkPaidButton')}
                  </Button>
                );

                return (
                  <Paper
                    key={claim.id}
                    variant="outlined"
                    sx={{ p: 1.75, borderRadius: 1.5, bgcolor: 'background.default' }}
                  >
                    <Stack spacing={1.25}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        spacing={1}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={700}>
                            {claim.claimant?.fullName ?? claim.claimantId}
                          </Typography>
                          {claim.claimant?.phoneNumber ? (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              display="block"
                              noWrap
                            >
                              {formatPhone(claim.claimant.phoneNumber)}
                            </Typography>
                          ) : null}
                        </Box>
                        <Stack direction="row" spacing={0.75} flexShrink={0}>
                          <Chip
                            label={translateEnum('IddirClaimType', claim.type)}
                            size="small"
                            variant="outlined"
                          />
                          <StatusChip
                            status={claim.status}
                            label={translateEnum('IddirClaimStatus', claim.status)}
                          />
                        </Stack>
                      </Stack>

                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {claim.reason}
                        </Typography>
                        {claim.description ? (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {claim.description}
                          </Typography>
                        ) : null}
                      </Box>

                      {claim.documentUrl ? (
                        <Box>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                            sx={{ mb: 0.5 }}
                          >
                            {t('pages.iddir.claimDocumentTitle')}
                          </Typography>
                          <ProtectedImage
                            src={claim.documentUrl}
                            alt={t('pages.iddir.claimDocumentAlt')}
                            height={140}
                          />
                        </Box>
                      ) : null}

                      <Grid container spacing={1.25}>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {t('pages.iddir.claimRequestedLabel')}
                          </Typography>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {formatMoney(claim.amountRequested)}
                          </Typography>
                        </Grid>
                        {claim.amountApproved ? (
                          <Grid item xs={6}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {t('pages.iddir.claimApprovedLabel')}
                            </Typography>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {formatMoney(claim.amountApproved)}
                            </Typography>
                          </Grid>
                        ) : null}
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {t('pages.iddir.claimCreatedLabel')}
                          </Typography>
                          <Typography variant="caption" noWrap>
                            {formatDateTime(claim.createdAt)}
                          </Typography>
                        </Grid>
                        {claim.decidedAt ? (
                          <Grid item xs={6}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {t('pages.iddir.claimDecidedLabel')}
                            </Typography>
                            <Typography variant="caption" noWrap>
                              {formatDateTime(claim.decidedAt)}
                            </Typography>
                          </Grid>
                        ) : null}
                      </Grid>

                      {claim.adminNote ? (
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {t('pages.iddir.claimNoteLabel')}
                          </Typography>
                          <Typography variant="body2">{claim.adminNote}</Typography>
                        </Box>
                      ) : null}

                      <Stack direction="row" spacing={1} flexWrap="wrap">
                        {claim.status === 'SUBMITTED' ? (
                          canApproveClaim ? (
                            approveClaimBtn
                          ) : (
                            <NotAvailable reason={t('common.notAvailableYet')}>
                              {approveClaimBtn}
                            </NotAvailable>
                          )
                        ) : null}

                        {canRejectClaim ? (
                          rejectClaimBtn
                        ) : (
                          <NotAvailable reason={t('common.notAvailableYet')}>
                            {rejectClaimBtn}
                          </NotAvailable>
                        )}

                        {canMarkPaid ? (
                          markPaidBtn
                        ) : (
                          <NotAvailable reason={t('common.notAvailableYet')}>
                            {markPaidBtn}
                          </NotAvailable>
                        )}
                      </Stack>
                    </Stack>
                  </Paper>
                );
              })}

              {claimsTotalPages > 1 ? (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 0.5 }}>
                  <Pagination
                    size="small"
                    page={claimsPage}
                    count={claimsTotalPages}
                    onChange={(_e, nextPage) => onClaimsPageChange(nextPage)}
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
