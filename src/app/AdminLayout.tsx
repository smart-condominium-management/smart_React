import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import CheckIcon from '@mui/icons-material/Check';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import DomainOutlinedIcon from '@mui/icons-material/DomainOutlined';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Popover,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  resolveActivityRoute,
  useAdminDashboardQuery,
} from '../features/admin/dashboard/dashboardQuery';
import {
  formatNotificationText,
  NOTIFICATIONS_DROPDOWN_LIMIT,
  resolveNotificationRoute,
  useMarkNotificationReadMutation,
  useNotificationsListQuery,
  useNotificationsUnreadCountQuery,
} from '../features/admin/notifications/notificationsQuery';
import { getPrimaryRole } from '../features/auth/authService';
import { useAuth } from '../features/auth/useAuth';
import { useLanguage } from '../i18n';
import { ApiError, getErrorMessageKey } from '../shared/api';
import { isCapabilityEnabled } from '../shared/capabilities';
import { formatDateTime } from '../shared/format';
import { useRealtimeStatus, type RealtimeConnectionState } from '../shared/realtime';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LanguageSwitcher,
  LoadingState,
  NotAvailable,
  useToast,
} from '../shared/ui';
import {
  DESIGN_TOKENS,
  DESKTOP_MIN_WIDTH_PX,
  SIDEBAR_WIDTH,
  THEME_MODES,
  useThemeMode,
  type ThemeMode,
} from '../theme';

interface NavItem {
  path: string;
  labelKey: string;
  icon: ReactNode;
  badgeCount?: number;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    path: '/dashboard',
    labelKey: 'nav.dashboard',
    icon: <DashboardOutlinedIcon fontSize="small" />,
  },
  { path: '/residents', labelKey: 'nav.residents', icon: <GroupOutlinedIcon fontSize="small" /> },
  { path: '/payments', labelKey: 'nav.payments', icon: <PaymentsOutlinedIcon fontSize="small" /> },
  { path: '/equb', labelKey: 'nav.equb', icon: <SavingsOutlinedIcon fontSize="small" /> },
  {
    path: '/iddir',
    labelKey: 'nav.iddir',
    icon: <VolunteerActivismOutlinedIcon fontSize="small" />,
  },
  {
    path: '/announcements',
    labelKey: 'nav.announcements',
    icon: <CampaignOutlinedIcon fontSize="small" />,
  },
  {
    path: '/maintenance',
    labelKey: 'nav.maintenance',
    icon: <AssignmentOutlinedIcon fontSize="small" />,
  },
  { path: '/community', labelKey: 'nav.community', icon: <ExploreOutlinedIcon fontSize="small" /> },
  {
    path: '/blocks-units',
    labelKey: 'nav.blocksUnits',
    icon: <DomainOutlinedIcon fontSize="small" />,
  },
];

const THEME_MODE_LABEL_KEYS: Record<ThemeMode, string> = {
  light: 'header.themeLight',
  dark: 'header.themeDark',
  system: 'header.themeSystem',
};

const REALTIME_LABEL_KEYS: Record<RealtimeConnectionState, string> = {
  connected: 'realtime.live',
  reconnecting: 'realtime.reconnecting',
  offline: 'realtime.offline',
};

export function AdminLayout() {
  const { t, translateAuditAction, translateEnum } = useLanguage();
  const { showToast } = useToast();
  const isDesktop = useMediaQuery(`(min-width:${DESKTOP_MIN_WIDTH_PX}px)`);
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, resolvedMode, setMode } = useThemeMode();
  const { user, isSuperAdmin, logout } = useAuth();
  const realtimeState = useRealtimeStatus();
  const dashboardQuery = useAdminDashboardQuery();

  const useRealNotifications = isCapabilityEnabled('notifications');
  const unreadCountQuery = useNotificationsUnreadCountQuery(useRealNotifications);
  const notificationsDropdownQuery = useNotificationsListQuery(
    1,
    NOTIFICATIONS_DROPDOWN_LIMIT,
    useRealNotifications,
  );
  const markReadMutation = useMarkNotificationReadMutation();

  const stats = dashboardQuery.data?.stats;
  const bellBadgeCount = useRealNotifications
    ? (unreadCountQuery.data ?? 0)
    : stats
      ? stats.pendingPayments + stats.pendingResidents + stats.openClaims
      : 0;
  const recentActivity = dashboardQuery.data?.recentActivity ?? [];
  const latestNotifications = notificationsDropdownQuery.data?.items ?? [];
  const dotColor =
    realtimeState === 'connected'
      ? 'success.main'
      : realtimeState === 'reconnecting'
        ? 'warning.main'
        : 'text.disabled';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellAnchor, setBellAnchor] = useState<HTMLElement | null>(null);
  const [themeAnchor, setThemeAnchor] = useState<HTMLElement | null>(null);
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [markingNotificationId, setMarkingNotificationId] = useState<string | null>(null);

  const handleMarkNotificationRead = async (notificationId: string) => {
    if (markingNotificationId === notificationId) {
      return;
    }
    setMarkingNotificationId(notificationId);
    try {
      await markReadMutation.mutateAsync(notificationId);
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    } finally {
      setMarkingNotificationId((prev) => (prev === notificationId ? null : prev));
    }
  };

  const tokens = resolvedMode === 'dark' ? DESIGN_TOKENS.dark : DESIGN_TOKENS.light;

  const sidebarContent = (
    <Box
      component="nav"
      aria-label={t('nav.sidebarLabel')}
      sx={{
        width: SIDEBAR_WIDTH,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
        p: 2,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 1, py: 1, mb: 2 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.5,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '1rem',
            flexShrink: 0,
          }}
        >
          {t('app.brandInitial')}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2} noWrap>
            {t('app.brand')}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" noWrap>
            {user?.condo?.name || t('app.condoFallback')}
          </Typography>
        </Box>
      </Stack>

      <List sx={{ flex: 1, p: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.path;
          const dynamicBadgeCount =
            item.path === '/residents'
              ? (stats?.pendingResidents ?? 0)
              : item.path === '/payments'
                ? (stats?.pendingPayments ?? 0)
                : item.badgeCount;
          return (
            <ListItemButton
              key={item.path}
              component={RouterLink}
              to={item.path}
              selected={isActive}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (!isDesktop) {
                  setMobileOpen(false);
                }
              }}
              sx={{
                py: 1,
                px: 1.5,
                borderRadius: 2,
                color: isActive ? tokens.navActiveText : 'text.secondary',
                bgcolor: isActive ? tokens.navActiveBg : 'transparent',
                '&.Mui-selected': {
                  bgcolor: tokens.navActiveBg,
                  color: tokens.navActiveText,
                  '&:hover': {
                    bgcolor: tokens.navActiveBg,
                  },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 34,
                  color: isActive ? tokens.navActiveText : 'text.secondary',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={t(item.labelKey)}
                primaryTypographyProps={{
                  variant: 'body2',
                  fontWeight: isActive ? 600 : 500,
                  noWrap: true,
                }}
              />
              {dynamicBadgeCount !== undefined && dynamicBadgeCount > 0 ? (
                <Box
                  component="span"
                  data-testid={
                    item.path === '/residents'
                      ? 'sidebar-residents-badge'
                      : item.path === '/payments'
                        ? 'sidebar-payments-badge'
                        : undefined
                  }
                  sx={{
                    ml: 1,
                    px: 0.875,
                    py: 0.125,
                    borderRadius: 99,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    lineHeight: 1.4,
                  }}
                >
                  {dynamicBadgeCount}
                </Box>
              ) : null}
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );

  const renderThemeIcon = () => {
    if (mode === 'dark') {
      return <DarkModeOutlinedIcon fontSize="small" />;
    }
    if (mode === 'light') {
      return <LightModeOutlinedIcon fontSize="small" />;
    }
    return <SettingsBrightnessOutlinedIcon fontSize="small" />;
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {isDesktop ? (
        <Box sx={{ width: SIDEBAR_WIDTH, flexShrink: 0 }}>{sidebarContent}</Box>
      ) : (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          PaperProps={{ sx: { width: SIDEBAR_WIDTH, backgroundImage: 'none' } }}
        >
          {sidebarContent}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Box
          component="header"
          sx={{
            px: { xs: 2, sm: 3 },
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: 'background.default',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {!isDesktop ? (
              <IconButton
                aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
                onClick={() => setMobileOpen((prev) => !prev)}
                edge="start"
              >
                <MenuIcon />
              </IconButton>
            ) : null}
          </Box>

          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              size="small"
              variant="outlined"
              aria-label={t('realtime.statusLabel')}
              data-realtime-state={realtimeState}
              icon={
                <Box
                  component="span"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: dotColor,
                    ml: 1,
                  }}
                />
              }
              label={t(REALTIME_LABEL_KEYS[realtimeState])}
              sx={{
                bgcolor: 'background.paper',
                borderColor: 'divider',
                fontWeight: 500,
              }}
            />

            <IconButton
              aria-label={t('header.notifications')}
              aria-haspopup="true"
              aria-expanded={Boolean(bellAnchor)}
              data-testid="notifications-bell-button"
              onClick={(e) => setBellAnchor(e.currentTarget)}
              sx={{
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
              }}
            >
              <Badge badgeContent={bellBadgeCount} color="primary">
                <NotificationsNoneOutlinedIcon fontSize="small" />
              </Badge>
            </IconButton>

            <Popover
              open={Boolean(bellAnchor)}
              anchorEl={bellAnchor}
              onClose={() => setBellAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              PaperProps={{ sx: { mt: 1, width: 380, maxWidth: 'calc(100vw - 24px)' } }}
            >
              <Box
                sx={{
                  px: 2,
                  py: 1.5,
                  borderBottom: 1,
                  borderColor: 'divider',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                }}
              >
                <Typography variant="subtitle2" fontWeight={700}>
                  {t('header.notifications')}
                </Typography>
                {useRealNotifications ? (
                  <Button
                    component={RouterLink}
                    to="/notifications"
                    size="small"
                    data-testid="notifications-view-all"
                    onClick={() => setBellAnchor(null)}
                  >
                    {t('header.viewAllNotifications')}
                  </Button>
                ) : null}
              </Box>
              <Box sx={{ maxHeight: 380, overflowY: 'auto', p: 1.5 }}>
                {useRealNotifications ? (
                  notificationsDropdownQuery.isLoading ? (
                    <LoadingState />
                  ) : notificationsDropdownQuery.isError ? (
                    <ErrorState
                      message={t(
                        getErrorMessageKey(
                          notificationsDropdownQuery.error instanceof ApiError
                            ? notificationsDropdownQuery.error.code
                            : null,
                        ),
                      )}
                      onRetry={() => void notificationsDropdownQuery.refetch()}
                    />
                  ) : latestNotifications.length === 0 ? (
                    <EmptyState title={t('header.noNotifications')} />
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={0.5}>
                      {latestNotifications.map((item) => {
                        const isUnread = item.readAt === null;
                        const targetRoute = resolveNotificationRoute(item.type);
                        const message = formatNotificationText(item, t);
                        const isMarking = markingNotificationId === item.id;

                        return (
                          <Box
                            key={item.id}
                            sx={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              justifyContent: 'space-between',
                              gap: 1,
                              py: 0.75,
                              px: 0.75,
                              borderRadius: 1,
                              bgcolor: isUnread ? 'action.hover' : 'transparent',
                            }}
                          >
                            <Box
                              component="button"
                              type="button"
                              disabled={isMarking || !isUnread}
                              onClick={() => {
                                if (isUnread) {
                                  void handleMarkNotificationRead(item.id);
                                }
                              }}
                              sx={{
                                flex: 1,
                                minWidth: 0,
                                border: 0,
                                p: 0,
                                m: 0,
                                background: 'none',
                                textAlign: 'left',
                                color: 'inherit',
                                font: 'inherit',
                                cursor: isUnread && !isMarking ? 'pointer' : 'default',
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 1,
                              }}
                            >
                              <Box
                                component="span"
                                aria-label={isUnread ? t('header.unreadIndicator') : undefined}
                                sx={{
                                  width: 7,
                                  height: 7,
                                  borderRadius: '50%',
                                  bgcolor: isUnread ? 'primary.main' : 'transparent',
                                  mt: 0.75,
                                  flexShrink: 0,
                                }}
                              />
                              <Box sx={{ minWidth: 0 }}>
                                <Typography variant="body2" fontWeight={isUnread ? 600 : 400}>
                                  {message}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  display="block"
                                  sx={{ whiteSpace: 'nowrap' }}
                                >
                                  {formatDateTime(item.createdAt)}
                                </Typography>
                              </Box>
                            </Box>
                            {targetRoute ? (
                              <Button
                                component={RouterLink}
                                to={targetRoute}
                                size="small"
                                onClick={() => {
                                  if (isUnread) {
                                    void handleMarkNotificationRead(item.id);
                                  }
                                  setBellAnchor(null);
                                }}
                                sx={{ flexShrink: 0 }}
                              >
                                {t('common.view')}
                              </Button>
                            ) : null}
                          </Box>
                        );
                      })}
                    </Stack>
                  )
                ) : !isCapabilityEnabled('dashboard') ? (
                  <NotAvailable
                    title={t('header.notifications')}
                    reason={t('header.notificationsUnavailable')}
                  />
                ) : dashboardQuery.isLoading ? (
                  <LoadingState />
                ) : dashboardQuery.isError ? (
                  <ErrorState
                    message={t(
                      getErrorMessageKey(
                        dashboardQuery.error instanceof ApiError ? dashboardQuery.error.code : null,
                      ),
                    )}
                    onRetry={() => void dashboardQuery.refetch()}
                  />
                ) : recentActivity.length === 0 ? (
                  <EmptyState title={t('header.noRecentActivity')} />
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
                          px: 0.5,
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {translateAuditAction(item.action)}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                            noWrap
                          >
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
                          onClick={() => setBellAnchor(null)}
                          sx={{ flexShrink: 0 }}
                        >
                          {t('common.view')}
                        </Button>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>
            </Popover>

            <LanguageSwitcher />

            <IconButton
              aria-label={t('header.themeMenuLabel')}
              aria-haspopup="true"
              aria-expanded={Boolean(themeAnchor)}
              onClick={(e) => setThemeAnchor(e.currentTarget)}
              sx={{
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
              }}
            >
              {renderThemeIcon()}
            </IconButton>

            <Menu
              anchorEl={themeAnchor}
              open={Boolean(themeAnchor)}
              onClose={() => setThemeAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              {THEME_MODES.map((themeOption) => (
                <MenuItem
                  key={themeOption}
                  selected={mode === themeOption}
                  onClick={() => {
                    setMode(themeOption);
                    setThemeAnchor(null);
                  }}
                >
                  <ListItemText>{t(THEME_MODE_LABEL_KEYS[themeOption])}</ListItemText>
                  {mode === themeOption ? <CheckIcon fontSize="small" sx={{ ml: 2 }} /> : null}
                </MenuItem>
              ))}
            </Menu>

            <Button
              aria-label={t('header.accountMenu')}
              aria-haspopup="true"
              aria-expanded={Boolean(profileAnchor)}
              onClick={(e) => setProfileAnchor(e.currentTarget)}
              color="inherit"
              endIcon={<KeyboardArrowDownIcon fontSize="small" />}
              sx={{
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
                borderRadius: 99,
                px: 1.25,
                py: 0.5,
              }}
            >
              <Avatar
                sx={{
                  width: 26,
                  height: 26,
                  mr: 1,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                {user?.fullName?.trim().charAt(0).toUpperCase() || t('app.brandInitial')}
              </Avatar>
              <Typography variant="body2" fontWeight={500} noWrap>
                {user?.fullName || t('header.accountFallback')}
              </Typography>
            </Button>

            <Menu
              anchorEl={profileAnchor}
              open={Boolean(profileAnchor)}
              onClose={() => setProfileAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              PaperProps={{ sx: { mt: 1, minWidth: 220 } }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography variant="subtitle2" fontWeight={600}>
                  {user?.fullName || t('header.accountFallback')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {translateEnum('Role', getPrimaryRole(user))}
                </Typography>
              </Box>
              <Divider />
              {isSuperAdmin ? (
                <MenuItem
                  onClick={() => {
                    setProfileAnchor(null);
                    navigate('/super');
                  }}
                >
                  {t('header.switchToSuper')}
                </MenuItem>
              ) : null}
              <MenuItem
                onClick={() => {
                  setProfileAnchor(null);
                  navigate('/change-password');
                }}
              >
                {t('header.changePassword')}
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setProfileAnchor(null);
                  setSignOutOpen(true);
                }}
                sx={{ color: 'error.main' }}
              >
                {t('header.signOut')}
              </MenuItem>
            </Menu>
          </Stack>
        </Box>

        <Box component="main" sx={{ flex: 1, p: { xs: 2, sm: 3 }, maxWidth: 1320, width: '100%' }}>
          <Outlet />
        </Box>
      </Box>

      <ConfirmDialog
        open={signOutOpen}
        title={t('header.signOutConfirmTitle')}
        description={t('header.signOutConfirmBody')}
        confirmLabel={t('header.signOut')}
        confirmColor="error"
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          void logout();
        }}
      />
    </Box>
  );
}
