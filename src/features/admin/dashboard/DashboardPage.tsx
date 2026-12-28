import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import {
  Box,
  Button,
  Divider,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useMemo, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../../i18n';
import { ApiError, getErrorMessageKey } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime, formatMoney } from '../../../shared/format';
import {
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  NotAvailable,
  PageHeader,
  StatusChip,
} from '../../../shared/ui';
import {
  useAnnouncementReadStatsQuery,
  useAnnouncementsQuery,
} from '../announcements/announcementsQuery';
import { createPaymentColumns } from '../payments/paymentColumns';
import { resolveActivityRoute, useAdminDashboardQuery } from './dashboardQuery';

interface StatCardItem {
  key: string;
  label: string;
  value: number;
  to: string;
  actionLabel: string;
  icon: ReactNode;
}

export function DashboardPage() {
  const { t, translateAuditAction, translateEnum } = useLanguage();
  const navigate = useNavigate();
  const canDashboard = isCapabilityEnabled('dashboard');
  const canReadStats = isCapabilityEnabled('announcementsReadStats');

  const dashboardQuery = useAdminDashboardQuery();
  const announcementsQuery = useAnnouncementsQuery();

  // Rule: select only from announcements that have a publishedAt timestamp,
  // choosing the newest item strictly by numeric Date.parse(publishedAt).
  const latestAnnouncement = useMemo(() => {
    const published = (announcementsQuery.data ?? []).filter(
      (item): item is typeof item & { publishedAt: string } =>
        typeof item.publishedAt === 'string' && !Number.isNaN(Date.parse(item.publishedAt)),
    );
    if (published.length === 0) {
      return null;
    }
    return [...published].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0];
  }, [announcementsQuery.data]);

  const readStatsQuery = useAnnouncementReadStatsQuery(latestAnnouncement?.id ?? null);
  const paymentColumns = useMemo(() => createPaymentColumns(t, translateEnum), [t, translateEnum]);

  if (!canDashboard) {
    return (
      <>
        <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />
        <NotAvailable title={t('pages.dashboard.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  if (dashboardQuery.isLoading) {
    return (
      <>
        <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />
        <LoadingState />
      </>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    const errCode =
      dashboardQuery.error instanceof ApiError ? dashboardQuery.error.code : undefined;
    return (
      <>
        <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />
        <ErrorState
          message={t(getErrorMessageKey(errCode))}
          onRetry={() => void dashboardQuery.refetch()}
        />
      </>
    );
  }

  const { stats, needsAttention, paymentsToApprove, recentActivity } = dashboardQuery.data;

  const statCards: readonly StatCardItem[] = [
    {
      key: 'pendingPayments',
      label: t('pages.dashboard.stats.pendingPayments'),
      value: stats.pendingPayments,
      to: '/payments',
      actionLabel: t('pages.dashboard.stats.pendingPaymentsAction'),
      icon: <PaymentsOutlinedIcon color="primary" />,
    },
    {
      key: 'pendingResidents',
      label: t('pages.dashboard.stats.pendingResidents'),
      value: stats.pendingResidents,
      to: '/residents',
      actionLabel: t('pages.dashboard.stats.pendingResidentsAction'),
      icon: <GroupOutlinedIcon color="primary" />,
    },
    {
      key: 'openClaims',
      label: t('pages.dashboard.stats.openClaims'),
      value: stats.openClaims,
      to: '/iddir',
      actionLabel: t('pages.dashboard.stats.openClaimsAction'),
      icon: <VolunteerActivismOutlinedIcon color="primary" />,
    },
  ];

  const readStatsErrorCode =
    readStatsQuery.error instanceof ApiError ? readStatsQuery.error.code : undefined;

  return (
    <Box>
      <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {statCards.map((card) => (
          <Grid item xs={12} md={4} key={card.key}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, height: '100%' }}>
              <Stack spacing={1.5} justifyContent="space-between" height="100%">
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                    {card.label}
                  </Typography>
                  {card.icon}
                </Stack>
                <Typography variant="h4" fontWeight={700}>
                  {card.value}
                </Typography>
                <Box>
                  <Button
                    component={RouterLink}
                    to={card.to}
                    size="small"
                    endIcon={<ArrowForwardOutlinedIcon fontSize="small" />}
                    sx={{ px: 0 }}
                  >
                    {card.actionLabel}
                  </Button>
                </Box>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={8}>
          <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
              >
                <Typography variant="h6" fontWeight={700}>
                  {t('pages.dashboard.pendingPaymentsSection.title')}
                </Typography>
                <Button component={RouterLink} to="/payments" size="small">
                  {t('pages.dashboard.pendingPaymentsSection.viewAll')}
                </Button>
              </Stack>

              <DataTable
                columns={paymentColumns}
                rows={paymentsToApprove}
                getRowId={(row) => row.id}
                emptyTitle={t('pages.dashboard.pendingPaymentsSection.emptyTitle')}
                emptyDescription={t('pages.dashboard.pendingPaymentsSection.emptyDescription')}
                onRowClick={() => navigate('/payments')}
              />
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                {t('pages.dashboard.needsAttentionSection.title')}
              </Typography>

              <Stack spacing={2.5}>
                <Box>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="subtitle2" fontWeight={700}>
                      {t('pages.dashboard.needsAttentionSection.claimsTitle')}
                    </Typography>
                    <Button component={RouterLink} to="/iddir" size="small">
                      {t('pages.dashboard.needsAttentionSection.claimsLink')}
                    </Button>
                  </Stack>

                  {needsAttention.claims.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {t('pages.dashboard.needsAttentionSection.claimsEmpty')}
                    </Typography>
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={1.25}>
                      {needsAttention.claims.map((claim) => (
                        <Box
                          key={claim.id}
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1.5,
                            py: 0.75,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {claim.claimant?.fullName ?? '—'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {claim.type ? translateEnum('IddirClaimType', claim.type) : '—'}
                              {claim.reason ? ` · ${claim.reason}` : ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {formatDateTime(claim.createdAt)}
                            </Typography>
                          </Box>
                          <Stack spacing={0.5} alignItems="flex-end" sx={{ flexShrink: 0 }}>
                            {claim.amountRequested ? (
                              <Typography variant="body2" fontWeight={700}>
                                {formatMoney(claim.amountRequested)}
                              </Typography>
                            ) : null}
                            {claim.status ? (
                              <StatusChip
                                status={claim.status}
                                label={translateEnum('IddirClaimStatus', claim.status)}
                              />
                            ) : null}
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>

                <Divider />

                <Box>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="subtitle2" fontWeight={700}>
                      {t('pages.dashboard.needsAttentionSection.reportsTitle')}
                    </Typography>
                    <Button component={RouterLink} to="/maintenance" size="small">
                      {t('pages.dashboard.needsAttentionSection.reportsLink')}
                    </Button>
                  </Stack>

                  {needsAttention.reports.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {t('pages.dashboard.needsAttentionSection.reportsEmpty')}
                    </Typography>
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={1.25}>
                      {needsAttention.reports.map((report) => (
                        <Box
                          key={report.id}
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1.5,
                            py: 0.75,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {report.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {report.category
                                ? translateEnum('ReportCategory', report.category)
                                : '—'}
                              {report.createdAt ? ` · ${formatDateTime(report.createdAt)}` : ''}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={0.75} sx={{ flexShrink: 0 }}>
                            {report.priority ? (
                              <StatusChip
                                status={report.priority}
                                label={translateEnum('ReportPriority', report.priority)}
                              />
                            ) : null}
                            {report.status ? (
                              <StatusChip
                                status={report.status}
                                label={translateEnum('ReportStatus', report.status)}
                              />
                            ) : null}
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>

                <Divider />

                <Box>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="subtitle2" fontWeight={700}>
                      {t('pages.dashboard.needsAttentionSection.equbsTitle')}
                    </Typography>
                    <Button component={RouterLink} to="/equb" size="small">
                      {t('pages.dashboard.needsAttentionSection.equbsLink')}
                    </Button>
                  </Stack>

                  {needsAttention.equbs.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {t('pages.dashboard.needsAttentionSection.equbsEmpty')}
                    </Typography>
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={1.25}>
                      {needsAttention.equbs.map((equb) => (
                        <Box
                          key={equb.id}
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1.5,
                            py: 0.75,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {equb.name}
                            </Typography>
                            {equb.currentRound !== undefined && equb.maxMembers !== undefined ? (
                              <Typography variant="caption" color="text.secondary" display="block">
                                {t('pages.dashboard.needsAttentionSection.equbRoundMeta', {
                                  round: equb.currentRound,
                                  maxMembers: equb.maxMembers,
                                })}
                              </Typography>
                            ) : null}
                          </Box>
                          {equb.status ? (
                            <StatusChip
                              status={equb.status}
                              label={translateEnum('EqubStatus', equb.status)}
                            />
                          ) : null}
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Stack>
            </Paper>
          </Stack>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
              <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" spacing={1} alignItems="center">
                    <CampaignOutlinedIcon fontSize="small" color="primary" />
                    <Typography variant="subtitle1" fontWeight={700}>
                      {t('pages.dashboard.readRateSection.title')}
                    </Typography>
                  </Stack>
                  <Button component={RouterLink} to="/announcements" size="small">
                    {t('pages.dashboard.readRateSection.viewAnnouncements')}
                  </Button>
                </Stack>

                {!canReadStats ? (
                  <NotAvailable
                    title={t('pages.dashboard.readRateSection.title')}
                    reason={t('common.notAvailableYet')}
                  />
                ) : announcementsQuery.isLoading ? (
                  <LoadingState />
                ) : announcementsQuery.isError ? (
                  <ErrorState
                    message={t(
                      getErrorMessageKey(
                        announcementsQuery.error instanceof ApiError
                          ? announcementsQuery.error.code
                          : undefined,
                      ),
                    )}
                    onRetry={() => void announcementsQuery.refetch()}
                  />
                ) : !latestAnnouncement ? (
                  <EmptyState
                    title={t('pages.dashboard.readRateSection.noAnnouncementsTitle')}
                    description={t('pages.dashboard.readRateSection.noAnnouncementsDescription')}
                  />
                ) : (
                  <Stack spacing={1.25}>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {latestAnnouncement.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(
                          latestAnnouncement.publishedAt ?? latestAnnouncement.createdAt,
                        )}
                      </Typography>
                    </Box>

                    {readStatsQuery.isLoading ? (
                      <LoadingState />
                    ) : readStatsQuery.isError ? (
                      <ErrorState
                        message={t(getErrorMessageKey(readStatsErrorCode))}
                        onRetry={() => void readStatsQuery.refetch()}
                      />
                    ) : readStatsQuery.data ? (
                      <Stack spacing={1}>
                        <Typography variant="body2" fontWeight={500}>
                          {t('pages.announcements.readStatsSummary', {
                            readCount: readStatsQuery.data.readCount,
                            totalResidents: readStatsQuery.data.totalResidents,
                            readPercentage: readStatsQuery.data.readPercentage,
                          })}
                        </Typography>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, Math.max(0, readStatsQuery.data.readPercentage))}
                          sx={{ height: 8, borderRadius: 99 }}
                        />
                        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                          <Typography variant="caption" color="text.secondary">
                            {`${t('pages.announcements.readStatsRead')}: ${readStatsQuery.data.readCount}`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {`${t('pages.announcements.readStatsUnread')}: ${readStatsQuery.data.unreadCount}`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {`${t('pages.announcements.readStatsTotal')}: ${readStatsQuery.data.totalResidents}`}
                          </Typography>
                        </Stack>
                      </Stack>
                    ) : null}
                  </Stack>
                )}
              </Stack>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                {t('pages.dashboard.recentActivitySection.title')}
              </Typography>

              {recentActivity.length === 0 ? (
                <EmptyState
                  title={t('pages.dashboard.recentActivitySection.emptyTitle')}
                  description={t('pages.dashboard.recentActivitySection.emptyDescription')}
                />
              ) : (
                <Stack divider={<Divider flexItem />} spacing={1}>
                  {recentActivity.map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        py: 0.75,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600} noWrap>
                          {translateAuditAction(item.action)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" noWrap>
                          {item.actor.fullName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {formatDateTime(item.createdAt)}
                        </Typography>
                      </Box>
                      <Button
                        component={RouterLink}
                        to={resolveActivityRoute(item.entityType, item.action)}
                        size="small"
                        sx={{ flexShrink: 0 }}
                      >
                        {t('common.view')}
                      </Button>
                    </Box>
                  ))}
                </Stack>
              )}
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
