import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Box, Button, Chip, Divider, Paper, Stack, Typography } from '@mui/material';
import { useMemo } from 'react';
import { t } from '../../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  type AdminBlockItem,
  type AdminUnitItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import { EmptyState, ErrorState, LoadingState, NotAvailable } from '../../../shared/ui';
import { groupUnitsByFloor } from './blocksUnitsQuery';

export interface BlockUnitsDetailPanelProps {
  block: AdminBlockItem | null;
  units: readonly AdminUnitItem[];
  unitsLoading: boolean;
  unitsError: ApiError | null;
  onRetryUnits: () => void;
  onOpenAddUnit: () => void;
}

export function BlockUnitsDetailPanel({
  block,
  units,
  unitsLoading,
  unitsError,
  onRetryUnits,
  onOpenAddUnit,
}: BlockUnitsDetailPanelProps) {
  const floorGroups = useMemo(() => groupUnitsByFloor(units), [units]);

  if (!block) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.blocksUnits.selectPromptTitle')}
          description={t('pages.blocksUnits.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const canListUnits = isCapabilityEnabled('unitsList');
  const canCreateUnit = isCapabilityEnabled('unitsCreate');
  const canEditDeleteUnit = isCapabilityEnabled('unitEditDelete');

  const addUnitBtn = (
    <Button
      variant="contained"
      size="small"
      startIcon={<AddOutlinedIcon fontSize="small" />}
      disabled={!canCreateUnit}
      onClick={onOpenAddUnit}
    >
      {t('pages.blocksUnits.addUnitButton')}
    </Button>
  );

  const editUnitBtn = (
    <Button
      variant="outlined"
      size="small"
      startIcon={<EditOutlinedIcon fontSize="small" />}
      disabled={!canEditDeleteUnit}
    >
      {t('pages.blocksUnits.editButton')}
    </Button>
  );

  const deleteUnitBtn = (
    <Button
      variant="outlined"
      color="error"
      size="small"
      startIcon={<DeleteOutlineIcon fontSize="small" />}
      disabled={!canEditDeleteUnit}
    >
      {t('pages.blocksUnits.deleteButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.blocksUnits.detailTitle')}
    >
      <Stack spacing={2.25}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.blocksUnits.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {block.name}
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ mt: 0.5 }}>
              <Typography variant="caption" color="text.secondary" noWrap>
                {block.floors !== null && block.floors !== undefined
                  ? t('pages.blocksUnits.floorsValue', { count: block.floors })
                  : t('pages.blocksUnits.floorsNotSet')}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {t('pages.blocksUnits.unitCountValue', { count: block._count.units })}
              </Typography>
            </Stack>
          </Box>
          {canCreateUnit ? (
            addUnitBtn
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{addUnitBtn}</NotAvailable>
          )}
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap">
          {canEditDeleteUnit ? (
            editUnitBtn
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{editUnitBtn}</NotAvailable>
          )}
          {canEditDeleteUnit ? (
            deleteUnitBtn
          ) : (
            <NotAvailable reason={t('common.notAvailableYet')}>{deleteUnitBtn}</NotAvailable>
          )}
        </Stack>

        <Divider />

        {!canListUnits ? (
          <NotAvailable
            title={t('pages.blocksUnits.detailTitle')}
            reason={t('common.notAvailableYet')}
          />
        ) : unitsLoading ? (
          <LoadingState />
        ) : unitsError ? (
          <ErrorState
            message={t(getErrorMessageKey(unitsError.code))}
            onRetry={onRetryUnits}
            retryLabel={t('common.retry')}
          />
        ) : floorGroups.length === 0 ? (
          <EmptyState
            title={t('pages.blocksUnits.emptyUnitsTitle')}
            description={t('pages.blocksUnits.emptyUnitsDescription')}
          />
        ) : (
          <Stack spacing={1.5}>
            {floorGroups.map((group) => (
              <Paper
                key={group.floorNo}
                variant="outlined"
                sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'background.default' }}
              >
                <Stack spacing={1}>
                  <Typography variant="subtitle2" fontWeight={600} noWrap>
                    {t('pages.blocksUnits.floorGroupLabel', { floor: group.floorNo })}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {group.units.map((unit) => (
                      <Chip key={unit.id} label={unit.unitNo} size="small" variant="outlined" />
                    ))}
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
