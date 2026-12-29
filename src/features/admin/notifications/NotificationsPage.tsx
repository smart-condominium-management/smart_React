import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import {
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemButton,
  Pagination,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useLanguage } from '../../../i18n';
import { ApiError, getErrorMessageKey, type NotificationItem } from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { formatDateTime } from '../../../shared/format';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  NotAvailable,
  PageHeader,
  useToast,
} from '../../../shared/ui';
import {
  formatNotificationText,
  NOTIFICATIONS_PAGE_LIMIT,
  resolveNotificationRoute,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsListQuery,
  useNotificationsUnreadCountQuery,
} from './notificationsQuery';

type NotificationFilterTab = 'ALL' | 'UNREAD';

export function NotificationsPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const canNotifications = isCapabilityEnabled('notifications');
  const [filterTab, setFilterTab] = useState<NotificationFilterTab>('ALL');
  const [page, setPage] = useState(1);
  const [markAllOpen, setMarkAllOpen] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const notificationsQuery = useNotificationsListQuery(
    page,
    NOTIFICATIONS_PAGE_LIMIT,
    canNotifications,
  );
  const unreadQuery = useNotificationsUnreadCountQuery(canNotifications);
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();

  const loadedRows = useMemo(
    () => notificationsQuery.data?.items ?? [],
    [notificationsQuery.data?.items],
  );

  const visibleRows = useMemo(() => {
    if (filterTab === 'UNREAD') {
      return loadedRows.filter((item) => item.readAt === null);
    }
    return loadedRows;
  }, [filterTab, loadedRows]);

  const handleTabChange = (_event: SyntheticEvent, nextTab: NotificationFilterTab) => {
    setFilterTab(nextTab);
  };

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.readAt !== null || markingId === item.id || markAllMutation.isPending) {
      return;
    }
    setMarkingId(item.id);
    try {
      await markReadMutation.mutateAsync(item.id);
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    } finally {
      setMarkingId((prev) => (prev === item.id ? null : prev));
    }
  };

  const handleConfirmMarkAll = async () => {
    if (markAllMutation.isPending) {
      return;
    }
    try {
      const res = await markAllMutation.mutateAsync();
      setMarkAllOpen(false);
      showToast(t('pages.notifications.markAllReadSuccess', { count: res.markedRead }), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    }
  };

  const markAllButton = (
    <Button
      variant="outlined"
      size="small"
      data-testid="mark-all-read-button"
      startIcon={<DoneAllOutlinedIcon fontSize="small" />}
      disabled={!canNotifications || markAllMutation.isPending}
      onClick={() => setMarkAllOpen(true)}
    >
      {markAllMutation.isPending
        ? t('pages.notifications.markingAllReadButton')
        : t('pages.notifications.markAllReadButton')}
    </Button>
  );

  if (!canNotifications) {
    return (
      <Box>
        <PageHeader
          title={t('pages.notifications.title')}
          subtitle={t('pages.notifications.subtitle')}
        />
        <NotAvailable title={t('pages.notifications.title')} reason={t('common.notAvailableYet')} />
      </Box>
    );
  }

  const errorCode =
    notificationsQuery.error instanceof ApiError ? notificationsQuery.error.code : undefined;
  const unreadCount = unreadQuery.data;
  const totalPages = notificationsQuery.data?.meta?.totalPages ?? 1;

  return (
    <Box>
      <PageHeader
        title={t('pages.notifications.title')}
        subtitle={t('pages.notifications.subtitle')}
        actions={markAllButton}
      />

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={filterTab}
          onChange={handleTabChange}
          aria-label={t('pages.notifications.title')}
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab value="ALL" label={t('pages.notifications.tabs.all')} />
          <Tab
            value="UNREAD"
            label={
              unreadCount !== undefined && unreadCount > 0
                ? `${t('pages.notifications.tabs.unread')} (${unreadCount})`
                : t('pages.notifications.tabs.unread')
            }
          />
        </Tabs>

        {filterTab === 'UNREAD' ? (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', px: 2, py: 1 }}
          >
            {t('pages.notifications.unreadFilterHint')}
          </Typography>
        ) : null}
      </Paper>

      {notificationsQuery.isLoading ? (
        <LoadingState />
      ) : notificationsQuery.isError ? (
        <ErrorState
          message={t(getErrorMessageKey(errorCode))}
          onRetry={() => void notificationsQuery.refetch()}
        />
      ) : visibleRows.length === 0 ? (
        <EmptyState
          title={
            filterTab === 'UNREAD'
              ? t('pages.notifications.emptyUnreadTitle')
              : t('pages.notifications.emptyAllTitle')
          }
          description={
            filterTab === 'UNREAD'
              ? t('pages.notifications.emptyUnreadDescription')
              : t('pages.notifications.emptyAllDescription')
          }
        />
      ) : (
        <>
          <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
            <List disablePadding>
              {visibleRows.map((item, idx) => {
                const isUnread = item.readAt === null;
                const isMarking = markingId === item.id;
                const targetRoute = resolveNotificationRoute(item.type);
                const message = formatNotificationText(item, t);

                return (
                  <Box key={item.id}>
                    {idx > 0 ? <Divider /> : null}
                    <ListItem
                      disablePadding
                      secondaryAction={
                        targetRoute ? (
                          <Button
                            component={RouterLink}
                            to={targetRoute}
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isUnread) {
                                void handleMarkRead(item);
                              }
                            }}
                          >
                            {t('common.view')}
                          </Button>
                        ) : undefined
                      }
                    >
                      <ListItemButton
                        onClick={() => void handleMarkRead(item)}
                        disabled={isMarking}
                        sx={{
                          py: 1.5,
                          px: 2,
                          pr: targetRoute ? 11 : 2,
                          alignItems: 'flex-start',
                          bgcolor: isUnread ? 'action.hover' : 'transparent',
                        }}
                      >
                        <Box
                          component="span"
                          aria-label={isUnread ? t('header.unreadIndicator') : undefined}
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: isUnread ? 'primary.main' : 'transparent',
                            border: isUnread ? 'none' : 1,
                            borderColor: isUnread ? 'transparent' : 'divider',
                            mt: 0.875,
                            mr: 1.5,
                            flexShrink: 0,
                          }}
                        />

                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                            sx={{ mb: 0.5 }}
                          >
                            <Typography variant="body2" fontWeight={isUnread ? 700 : 500}>
                              {message}
                            </Typography>
                            <Chip
                              size="small"
                              variant="outlined"
                              color={isUnread ? 'primary' : 'default'}
                              label={
                                isUnread
                                  ? t('pages.notifications.unreadChip')
                                  : t('pages.notifications.readChip')
                              }
                            />
                          </Stack>

                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                          >
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ whiteSpace: 'nowrap' }}
                            >
                              {formatDateTime(item.createdAt)}
                            </Typography>
                            {item.readAt ? (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ whiteSpace: 'nowrap' }}
                              >
                                {t('pages.notifications.readAtLabel', {
                                  time: formatDateTime(item.readAt),
                                })}
                              </Typography>
                            ) : null}
                            <Typography variant="caption" color="text.secondary">
                              {item.type}
                            </Typography>
                          </Stack>
                        </Box>
                      </ListItemButton>
                    </ListItem>
                  </Box>
                );
              })}
            </List>
          </Paper>

          {totalPages > 1 ? (
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_e, nextPage) => setPage(nextPage)}
                color="primary"
                shape="rounded"
              />
            </Box>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={markAllOpen}
        title={t('pages.notifications.markAllReadTitle')}
        description={t('pages.notifications.markAllReadBody')}
        confirmLabel={t('pages.notifications.markAllReadButton')}
        cancelLabel={t('common.cancel')}
        loading={markAllMutation.isPending}
        onCancel={() => {
          if (!markAllMutation.isPending) {
            setMarkAllOpen(false);
          }
        }}
        onConfirm={() => void handleConfirmMarkAll()}
      />
    </Box>
  );
}
