import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import { Box, Button, Chip, Grid, MenuItem, Select, Stack, Typography } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../../i18n';
import {
  ApiError,
  getErrorDisplayMessage,
  getErrorMessageKey,
  queryKeys,
  type AdminPromotionItem,
  type LostFoundItem,
  type RoomListingItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import {
  LOST_FOUND_STATUSES,
  ROOM_LISTING_STATUSES,
  type LostFoundStatus,
  type RoomListingStatus,
} from '../../../shared/enums';
import { formatDateTime, formatMoney, formatPhone } from '../../../shared/format';
import {
  ConfirmDialog,
  DataTable,
  NotAvailable,
  PageHeader,
  StatusChip,
  useToast,
  type DataTableColumn,
} from '../../../shared/ui';
import { AddRoomDialog } from './AddRoomDialog';
import {
  resolveTrilingualField,
  useAdminPromotionsQuery,
  useCreateRoomMutation,
  useLostFoundQuery,
  useRoomsQuery,
  useUpdateLostFoundStatusMutation,
  useUpdateRoomStatusMutation,
  useVerifyLostFoundClaimMutation,
  type CreateRoomInput,
} from './communityQuery';
import { LostFoundDetailPanel } from './LostFoundDetailPanel';
import { SubmitOfferCard } from './SubmitOfferCard';

export function CommunityPage() {
  const { language, t, translateEnum } = useLanguage();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [addRoomOpen, setAddRoomOpen] = useState(false);
  const [addRoomError, setAddRoomError] = useState<ApiError | null>(null);
  const [updatingRoomId, setUpdatingRoomId] = useState<string | null>(null);
  const [updatingLostFoundId, setUpdatingLostFoundId] = useState<string | null>(null);
  const [selectedLostFoundId, setSelectedLostFoundId] = useState<string | null>(null);
  const [verifyClaimTarget, setVerifyClaimTarget] = useState<LostFoundItem | null>(null);
  const [promotionsPage, setPromotionsPage] = useState(1);

  const canListLostFound = isCapabilityEnabled('lostFoundList');
  const canUpdateLostFound = isCapabilityEnabled('lostFoundUpdateStatus');
  const canListRooms = isCapabilityEnabled('roomsList');
  const canCreateRoom = isCapabilityEnabled('roomsCreate');
  const canUpdateRoom = isCapabilityEnabled('roomsUpdateStatus');
  const canListPromotions = isCapabilityEnabled('adminPromotionsList');

  const lostFoundQuery = useLostFoundQuery();
  const roomsQuery = useRoomsQuery();
  const promotionsQuery = useAdminPromotionsQuery(promotionsPage);
  const createRoomMutation = useCreateRoomMutation();
  const updateRoomStatusMutation = useUpdateRoomStatusMutation();
  const updateLostFoundStatusMutation = useUpdateLostFoundStatusMutation();
  const verifyClaimMutation = useVerifyLostFoundClaimMutation();

  const loadedLostFound = useMemo(
    () => lostFoundQuery.data?.items ?? [],
    [lostFoundQuery.data?.items],
  );

  const selectedLostFound = useMemo(
    () => loadedLostFound.find((item) => item.id === selectedLostFoundId) ?? null,
    [loadedLostFound, selectedLostFoundId],
  );

  const handleRoomStatusChange = async (roomId: string, nextStatus: RoomListingStatus) => {
    if (updateRoomStatusMutation.isPending) {
      return;
    }
    setUpdatingRoomId(roomId);
    try {
      await updateRoomStatusMutation.mutateAsync({ roomId, status: nextStatus });
      showToast(t('pages.community.rooms.statusUpdateSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    } finally {
      setUpdatingRoomId(null);
    }
  };

  const handleLostFoundStatusChange = async (itemId: string, nextStatus: LostFoundStatus) => {
    if (updateLostFoundStatusMutation.isPending) {
      return;
    }
    setUpdatingLostFoundId(itemId);
    try {
      await updateLostFoundStatusMutation.mutateAsync({ itemId, status: nextStatus });
      showToast(t('pages.community.lostFound.statusUpdateSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      showToast(t(getErrorMessageKey(apiErr.code)), 'error');
    } finally {
      setUpdatingLostFoundId(null);
    }
  };

  const handleCreateRoom = async (input: CreateRoomInput) => {
    if (createRoomMutation.isPending) {
      return;
    }
    setAddRoomError(null);
    try {
      await createRoomMutation.mutateAsync(input);
      setAddRoomOpen(false);
      showToast(t('pages.community.rooms.createSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setAddRoomError(apiErr);
      showToast(getErrorDisplayMessage(apiErr, t), 'error');
    }
  };

  const handleConfirmVerifyClaim = async () => {
    if (!verifyClaimTarget || verifyClaimMutation.isPending) {
      return;
    }
    try {
      await verifyClaimMutation.mutateAsync(verifyClaimTarget.id);
      setVerifyClaimTarget(null);
      showToast(t('pages.community.lostFound.verifyClaimSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setVerifyClaimTarget(null);
      if (apiErr.code === 'INVALID_STATE' || apiErr.code === 'NOT_FOUND') {
        await queryClient.invalidateQueries({ queryKey: queryKeys.lostFound });
      }
      showToast(
        getErrorDisplayMessage(apiErr, t),
        apiErr.code === 'INVALID_STATE' ? 'warning' : 'error',
      );
    }
  };

  const lostFoundColumns = useMemo<readonly DataTableColumn<LostFoundItem>[]>(
    () => [
      {
        id: 'title',
        label: t('pages.community.lostFound.columns.title'),
        minWidth: 160,
        render: (row) => {
          const resolvedTitle = resolveTrilingualField(row, 'title', language) ?? '—';
          return (
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {resolvedTitle}
              </Typography>
              {row.location ? (
                <Typography variant="caption" color="text.secondary" display="block">
                  {row.location}
                </Typography>
              ) : null}
            </Box>
          );
        },
      },
      {
        id: 'type',
        label: t('pages.community.lostFound.columns.type'),
        noWrap: true,
        render: (row) => (
          <Chip
            label={translateEnum('LostFoundType', row.type)}
            color={row.type === 'LOST' ? 'warning' : 'info'}
            size="small"
            variant="outlined"
          />
        ),
      },
      {
        id: 'category',
        label: t('pages.community.lostFound.columns.category'),
        noWrap: true,
        render: (row) => translateEnum('LostFoundCategory', row.category),
      },
      {
        id: 'reporter',
        label: t('pages.community.lostFound.columns.reporter'),
        noWrap: true,
        render: (row) => row.reporter?.fullName ?? '—',
      },
      {
        id: 'status',
        label: t('pages.community.lostFound.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('LostFoundStatus', row.status)} />
        ),
      },
      {
        id: 'date',
        label: t('pages.community.lostFound.columns.date'),
        noWrap: true,
        render: (row) => formatDateTime(row.dateLostFound),
      },
      {
        id: 'updateStatus',
        label: t('pages.community.lostFound.columns.updateStatus'),
        noWrap: true,
        render: (row) => {
          const selectEl = (
            <Select
              size="small"
              value={row.status}
              disabled={!canUpdateLostFound || updatingLostFoundId === row.id}
              inputProps={{
                'aria-label': `${t('pages.community.lostFound.statusUpdateAriaLabel')} ${resolveTrilingualField(row, 'title', language) ?? row.id}`,
              }}
              onChange={(event) =>
                void handleLostFoundStatusChange(row.id, event.target.value as LostFoundStatus)
              }
              sx={{ minWidth: 120 }}
            >
              {LOST_FOUND_STATUSES.map((statusOpt) => (
                <MenuItem key={statusOpt} value={statusOpt}>
                  {translateEnum('LostFoundStatus', statusOpt)}
                </MenuItem>
              ))}
            </Select>
          );
          return (
            <Box onClick={(event) => event.stopPropagation()}>
              {canUpdateLostFound ? (
                selectEl
              ) : (
                <NotAvailable reason={t('common.notAvailableYet')}>{selectEl}</NotAvailable>
              )}
            </Box>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canUpdateLostFound, language, t, translateEnum, updatingLostFoundId],
  );

  const roomColumns = useMemo<readonly DataTableColumn<RoomListingItem>[]>(
    () => [
      {
        id: 'title',
        label: t('pages.community.rooms.columns.title'),
        render: (row) => {
          const resolvedTitle = resolveTrilingualField(row, 'title', language) ?? '—';
          const locationMeta =
            row.blockName && row.floorNo != null
              ? t('pages.community.rooms.floorLocationMeta', {
                  block: row.blockName,
                  floor: row.floorNo,
                })
              : row.blockName
                ? row.blockName
                : row.floorNo != null
                  ? t('pages.community.rooms.floorOnlyMeta', { floor: row.floorNo })
                  : null;
          return (
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {resolvedTitle}
              </Typography>
              {locationMeta ? (
                <Typography variant="caption" color="text.secondary" display="block">
                  {locationMeta}
                </Typography>
              ) : null}
            </Box>
          );
        },
      },
      {
        id: 'model',
        label: t('pages.community.rooms.columns.model'),
        noWrap: true,
        render: (row) => translateEnum('RoomModel', row.model),
      },
      {
        id: 'price',
        label: t('pages.community.rooms.columns.price'),
        noWrap: true,
        align: 'right',
        render: (row) => formatMoney(row.price),
      },
      {
        id: 'contact',
        label: t('pages.community.rooms.columns.contact'),
        noWrap: true,
        render: (row) => formatPhone(row.contactPhone),
      },
      {
        id: 'status',
        label: t('pages.community.rooms.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('RoomListingStatus', row.status)} />
        ),
      },
      {
        id: 'createdAt',
        label: t('pages.community.rooms.columns.createdAt'),
        noWrap: true,
        render: (row) => formatDateTime(row.createdAt),
      },
      {
        id: 'updateStatus',
        label: t('pages.community.rooms.columns.updateStatus'),
        noWrap: true,
        render: (row) => {
          const selectEl = (
            <Select
              size="small"
              value={row.status}
              disabled={!canUpdateRoom || updatingRoomId === row.id}
              inputProps={{
                'aria-label': `${t('pages.community.rooms.statusUpdateAriaLabel')} ${resolveTrilingualField(row, 'title', language) ?? row.id}`,
              }}
              onChange={(event) =>
                void handleRoomStatusChange(row.id, event.target.value as RoomListingStatus)
              }
              sx={{ minWidth: 125 }}
            >
              {ROOM_LISTING_STATUSES.map((statusOpt) => (
                <MenuItem key={statusOpt} value={statusOpt}>
                  {translateEnum('RoomListingStatus', statusOpt)}
                </MenuItem>
              ))}
            </Select>
          );
          return canUpdateRoom ? (
            selectEl
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{selectEl}</NotAvailable>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canUpdateRoom, language, t, translateEnum, updatingRoomId],
  );

  const promotionColumns = useMemo<readonly DataTableColumn<AdminPromotionItem>[]>(
    () => [
      {
        id: 'title',
        label: t('pages.community.offers.columns.title'),
        minWidth: 180,
        render: (row) => {
          const resolvedTitle = resolveTrilingualField(row, 'title', language) ?? '—';
          return (
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {resolvedTitle}
              </Typography>
              {row.businessName ? (
                <Typography variant="caption" color="text.secondary" display="block">
                  {row.businessName}
                </Typography>
              ) : null}
            </Box>
          );
        },
      },
      {
        id: 'category',
        label: t('pages.community.offers.columns.category'),
        noWrap: true,
        render: (row) => translateEnum('PromotionCategory', row.category),
      },
      {
        id: 'price',
        label: t('pages.community.offers.columns.price'),
        noWrap: true,
        align: 'right',
        render: (row) => formatMoney(row.price),
      },
      {
        id: 'status',
        label: t('pages.community.offers.columns.status'),
        noWrap: true,
        render: (row) => (
          <StatusChip status={row.status} label={translateEnum('PromotionStatus', row.status)} />
        ),
      },
      {
        id: 'expiresAt',
        label: t('pages.community.offers.columns.expiresAt'),
        noWrap: true,
        render: (row) => formatDateTime(row.expiresAt),
      },
      {
        id: 'createdAt',
        label: t('pages.community.offers.columns.createdAt'),
        noWrap: true,
        render: (row) => formatDateTime(row.createdAt),
      },
    ],
    [language, t, translateEnum],
  );

  const addRoomButton = (
    <Button
      variant="contained"
      size="small"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCreateRoom}
      onClick={() => {
        setAddRoomError(null);
        setAddRoomOpen(true);
      }}
    >
      {t('pages.community.rooms.addRoomButton')}
    </Button>
  );

  const lostFoundErrorCode =
    lostFoundQuery.error instanceof ApiError ? lostFoundQuery.error.code : undefined;
  const roomsErrorCode = roomsQuery.error instanceof ApiError ? roomsQuery.error.code : undefined;
  const promotionsErrorCode =
    promotionsQuery.error instanceof ApiError ? promotionsQuery.error.code : undefined;

  return (
    <Box>
      <PageHeader title={t('pages.community.title')} subtitle={t('pages.community.subtitle')} />

      <Stack spacing={4}>
        {/* Section 1: Lost & found */}
        <Box component="section" aria-label={t('pages.community.lostFound.sectionTitle')}>
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="h6" fontWeight={700}>
              {t('pages.community.lostFound.sectionTitle')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('pages.community.lostFound.sectionSubtitle')}
            </Typography>
          </Box>

          {!canListLostFound ? (
            <NotAvailable
              title={t('pages.community.lostFound.sectionTitle')}
              reason={t('common.notAvailableYet')}
            />
          ) : (
            <Grid container spacing={2.5} alignItems="flex-start">
              <Grid item xs={12} lg={8}>
                <DataTable
                  columns={lostFoundColumns}
                  rows={loadedLostFound}
                  getRowId={(row) => row.id}
                  loading={lostFoundQuery.isLoading}
                  errorMessage={
                    lostFoundQuery.isError ? t(getErrorMessageKey(lostFoundErrorCode)) : null
                  }
                  onRetry={() => void lostFoundQuery.refetch()}
                  emptyTitle={t('pages.community.lostFound.emptyTitle')}
                  emptyDescription={t('pages.community.lostFound.emptyDescription')}
                  onRowClick={(row) => setSelectedLostFoundId(row.id)}
                  selectedRowId={selectedLostFound?.id ?? null}
                />
              </Grid>
              <Grid item xs={12} lg={4}>
                <LostFoundDetailPanel
                  selectedItem={selectedLostFound}
                  verifying={verifyClaimMutation.isPending}
                  onRequestVerifyClaim={(item) => setVerifyClaimTarget(item)}
                />
              </Grid>
            </Grid>
          )}
        </Box>

        {/* Section 2: Free rooms */}
        <Box component="section" aria-label={t('pages.community.rooms.sectionTitle')}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
            sx={{ mb: 1.5 }}
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {t('pages.community.rooms.sectionTitle')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('pages.community.rooms.sectionSubtitle')}
              </Typography>
            </Box>
            {canCreateRoom ? (
              addRoomButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{addRoomButton}</NotAvailable>
            )}
          </Stack>

          {!canListRooms ? (
            <NotAvailable
              title={t('pages.community.rooms.sectionTitle')}
              reason={t('common.notAvailableYet')}
            />
          ) : (
            <DataTable
              columns={roomColumns}
              rows={roomsQuery.data?.items ?? []}
              getRowId={(row) => row.id}
              loading={roomsQuery.isLoading}
              errorMessage={roomsQuery.isError ? t(getErrorMessageKey(roomsErrorCode)) : null}
              onRetry={() => void roomsQuery.refetch()}
              emptyTitle={t('pages.community.rooms.emptyTitle')}
              emptyDescription={t('pages.community.rooms.emptyDescription')}
            />
          )}
        </Box>

        {/* Section 3: Offers */}
        <Box component="section" aria-label={t('pages.community.offers.sectionTitle')}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
            {t('pages.community.offers.sectionTitle')}
          </Typography>

          <Stack spacing={2.5}>
            <Box>
              <Typography variant="subtitle1" fontWeight={700}>
                {t('pages.community.offers.listTitle')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {t('pages.community.offers.listSubtitle')}
              </Typography>

              {!canListPromotions ? (
                <NotAvailable
                  title={t('pages.community.offers.listTitle')}
                  reason={t('common.notAvailableYet')}
                />
              ) : (
                <DataTable
                  columns={promotionColumns}
                  rows={promotionsQuery.data?.items ?? []}
                  getRowId={(row) => row.id}
                  loading={promotionsQuery.isLoading}
                  errorMessage={
                    promotionsQuery.isError ? t(getErrorMessageKey(promotionsErrorCode)) : null
                  }
                  onRetry={() => void promotionsQuery.refetch()}
                  emptyTitle={t('pages.community.offers.emptyListTitle')}
                  emptyDescription={t('pages.community.offers.emptyListDescription')}
                  page={promotionsQuery.data?.meta?.page ?? promotionsPage}
                  totalPages={promotionsQuery.data?.meta?.totalPages ?? 1}
                  onPageChange={(nextPage) => setPromotionsPage(nextPage)}
                />
              )}
            </Box>

            <SubmitOfferCard />
          </Stack>
        </Box>
      </Stack>

      <AddRoomDialog
        open={addRoomOpen}
        loading={createRoomMutation.isPending}
        apiError={addRoomError}
        onCancel={() => {
          setAddRoomOpen(false);
          setAddRoomError(null);
        }}
        onSubmit={(input) => void handleCreateRoom(input)}
      />

      <ConfirmDialog
        open={Boolean(verifyClaimTarget)}
        title={t('pages.community.lostFound.verifyClaimConfirmTitle')}
        description={t('pages.community.lostFound.verifyClaimConfirmDescription')}
        confirmLabel={
          verifyClaimMutation.isPending
            ? t('pages.community.lostFound.verifyingClaimButton')
            : t('pages.community.lostFound.verifyClaimButton')
        }
        confirmColor="primary"
        loading={verifyClaimMutation.isPending}
        onCancel={() => {
          if (!verifyClaimMutation.isPending) {
            setVerifyClaimTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmVerifyClaim()}
      />
    </Box>
  );
}
