import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Box, Button, Grid, IconButton, Stack, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../../i18n';
import {
  ApiError,
  getErrorDisplayMessage,
  getErrorMessageKey,
  type AdminBlockItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import {
  DataTable,
  NotAvailable,
  PageHeader,
  useToast,
  type DataTableColumn,
} from '../../../shared/ui';
import { AddBlockDialog } from './AddBlockDialog';
import { AddUnitDialog } from './AddUnitDialog';
import {
  useBlocksQuery,
  useBlockUnitsQuery,
  useCreateBlockMutation,
  useCreateUnitMutation,
  type CreateBlockInput,
  type CreateUnitInput,
} from './blocksUnitsQuery';
import { BlockUnitsDetailPanel } from './BlockUnitsDetailPanel';

export function BlocksUnitsPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [addBlockOpen, setAddBlockOpen] = useState(false);
  const [addBlockError, setAddBlockError] = useState<ApiError | null>(null);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [addUnitError, setAddUnitError] = useState<ApiError | null>(null);

  const canListBlocks = isCapabilityEnabled('blocksList');
  const canCreateBlock = isCapabilityEnabled('blocksCreate');
  const canCreateUnit = isCapabilityEnabled('unitsCreate');
  const canEditDeleteBlock = isCapabilityEnabled('blockEditDelete');

  const blocksQuery = useBlocksQuery(page);
  const unitsQuery = useBlockUnitsQuery(selectedBlockId);
  const createBlockMutation = useCreateBlockMutation();
  const createUnitMutation = useCreateUnitMutation();

  const loadedBlocks = useMemo(() => blocksQuery.data?.items ?? [], [blocksQuery.data?.items]);

  const selectedBlock = useMemo(
    () => loadedBlocks.find((item) => item.id === selectedBlockId) ?? null,
    [loadedBlocks, selectedBlockId],
  );

  const columns = useMemo<readonly DataTableColumn<AdminBlockItem>[]>(
    () => [
      {
        id: 'name',
        label: t('pages.blocksUnits.columns.name'),
        render: (row) => (
          <Typography variant="body2" fontWeight={600}>
            {row.name}
          </Typography>
        ),
      },
      {
        id: 'floors',
        label: t('pages.blocksUnits.columns.floors'),
        noWrap: true,
        align: 'right',
        render: (row) =>
          row.floors !== null && row.floors !== undefined ? String(row.floors) : '—',
      },
      {
        id: 'units',
        label: t('pages.blocksUnits.columns.units'),
        noWrap: true,
        align: 'right',
        render: (row) => String(row._count.units),
      },
      {
        id: 'actions',
        label: t('pages.blocksUnits.columns.actions'),
        noWrap: true,
        align: 'right',
        render: () => (
          <Stack
            direction="row"
            spacing={0.5}
            justifyContent="flex-end"
            onClick={(event) => event.stopPropagation()}
          >
            {canEditDeleteBlock ? (
              <IconButton size="small" aria-label={t('pages.blocksUnits.editButton')}>
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>
                <IconButton size="small" disabled aria-label={t('pages.blocksUnits.editButton')}>
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              </NotAvailable>
            )}
            {canEditDeleteBlock ? (
              <IconButton
                size="small"
                color="error"
                aria-label={t('pages.blocksUnits.deleteButton')}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>
                <IconButton
                  size="small"
                  color="error"
                  disabled
                  aria-label={t('pages.blocksUnits.deleteButton')}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </NotAvailable>
            )}
          </Stack>
        ),
      },
    ],
    [canEditDeleteBlock, t],
  );

  const handleCreateBlock = async (input: CreateBlockInput) => {
    if (createBlockMutation.isPending) {
      return;
    }
    setAddBlockError(null);
    try {
      const created = await createBlockMutation.mutateAsync(input);
      setAddBlockOpen(false);
      setSelectedBlockId(created.id);
      showToast(t('pages.blocksUnits.addBlockSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setAddBlockError(apiErr);
      const toastMsg =
        apiErr.status === 409 && apiErr.code === 'UNKNOWN_ERROR'
          ? t('pages.blocksUnits.duplicateConflictError')
          : getErrorDisplayMessage(apiErr, t);
      showToast(toastMsg, 'error');
    }
  };

  const handleCreateUnit = async (input: CreateUnitInput) => {
    if (createUnitMutation.isPending) {
      return;
    }
    setAddUnitError(null);
    try {
      await createUnitMutation.mutateAsync(input);
      setAddUnitOpen(false);
      setSelectedBlockId(input.blockId);
      showToast(t('pages.blocksUnits.addUnitSuccess'), 'success');
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('UNKNOWN_ERROR', 0);
      setAddUnitError(apiErr);
      const toastMsg =
        apiErr.status === 409 && apiErr.code === 'UNKNOWN_ERROR'
          ? t('pages.blocksUnits.duplicateConflictError')
          : getErrorDisplayMessage(apiErr, t);
      showToast(toastMsg, 'error');
    }
  };

  const addBlockBtn = (
    <Button
      variant="contained"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCreateBlock}
      onClick={() => {
        setAddBlockError(null);
        setAddBlockOpen(true);
      }}
    >
      {t('pages.blocksUnits.addBlockButton')}
    </Button>
  );

  const addUnitBtn = (
    <Button
      variant="outlined"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCreateUnit || loadedBlocks.length === 0}
      onClick={() => {
        setAddUnitError(null);
        setAddUnitOpen(true);
      }}
    >
      {t('pages.blocksUnits.addUnitButton')}
    </Button>
  );

  const headerActions = (
    <Stack direction="row" spacing={1.25}>
      {canCreateUnit ? (
        addUnitBtn
      ) : (
        <NotAvailable reason={t('common.notAvailableYet')}>{addUnitBtn}</NotAvailable>
      )}
      {canCreateBlock ? (
        addBlockBtn
      ) : (
        <NotAvailable reason={t('common.notAvailableYet')}>{addBlockBtn}</NotAvailable>
      )}
    </Stack>
  );

  if (!canListBlocks) {
    return (
      <>
        <PageHeader
          title={t('pages.blocksUnits.title')}
          subtitle={t('pages.blocksUnits.subtitle')}
          actions={headerActions}
        />
        <NotAvailable title={t('pages.blocksUnits.title')} reason={t('common.notAvailableYet')} />
      </>
    );
  }

  const listErrorCode = blocksQuery.error instanceof ApiError ? blocksQuery.error.code : undefined;
  const unitsError =
    unitsQuery.error instanceof ApiError
      ? unitsQuery.error
      : unitsQuery.isError
        ? new ApiError('UNKNOWN_ERROR', 0)
        : null;

  return (
    <Box>
      <PageHeader
        title={t('pages.blocksUnits.title')}
        subtitle={t('pages.blocksUnits.subtitle')}
        actions={headerActions}
      />

      <Grid container spacing={2.5} alignItems="flex-start">
        <Grid item xs={12} lg={7}>
          <DataTable
            columns={columns}
            rows={loadedBlocks}
            getRowId={(row) => row.id}
            loading={blocksQuery.isLoading}
            errorMessage={blocksQuery.isError ? t(getErrorMessageKey(listErrorCode)) : null}
            onRetry={() => void blocksQuery.refetch()}
            emptyTitle={t('pages.blocksUnits.emptyBlocksTitle')}
            emptyDescription={t('pages.blocksUnits.emptyBlocksDescription')}
            onRowClick={(row) => setSelectedBlockId(row.id)}
            selectedRowId={selectedBlock?.id ?? null}
            page={blocksQuery.data?.meta?.page ?? page}
            totalPages={blocksQuery.data?.meta?.totalPages ?? 1}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setSelectedBlockId(null);
            }}
          />
        </Grid>

        <Grid item xs={12} lg={5}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <BlockUnitsDetailPanel
              block={selectedBlock}
              units={unitsQuery.data ?? []}
              unitsLoading={unitsQuery.isLoading}
              unitsError={unitsError}
              onRetryUnits={() => void unitsQuery.refetch()}
              onOpenAddUnit={() => {
                setAddUnitError(null);
                setAddUnitOpen(true);
              }}
            />
          </Box>
        </Grid>
      </Grid>

      <AddBlockDialog
        open={addBlockOpen}
        existingBlocks={loadedBlocks}
        loading={createBlockMutation.isPending}
        apiError={addBlockError}
        onCancel={() => {
          setAddBlockOpen(false);
          setAddBlockError(null);
        }}
        onSubmit={(input) => void handleCreateBlock(input)}
      />

      <AddUnitDialog
        open={addUnitOpen}
        blocks={loadedBlocks}
        defaultBlockId={selectedBlock?.id ?? null}
        loadedBlockUnits={unitsQuery.data ?? []}
        loading={createUnitMutation.isPending}
        apiError={addUnitError}
        onCancel={() => {
          setAddUnitOpen(false);
          setAddUnitError(null);
        }}
        onSubmit={(input) => void handleCreateUnit(input)}
      />
    </Box>
  );
}
