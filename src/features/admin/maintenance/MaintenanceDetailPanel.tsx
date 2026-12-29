import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import ImageNotSupportedOutlinedIcon from '@mui/icons-material/ImageNotSupportedOutlined';
import {
  Box,
  Button,
  Divider,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { t, translateEnum } from '../../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  type AdminReportDetail,
  type AdminReportItem,
  type ReportReplyItem,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import {
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  type ReportPriority,
  type ReportStatus,
} from '../../../shared/enums';
import { formatDateTime, formatPhone } from '../../../shared/format';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NotAvailable,
  ProtectedImage,
  StatusChip,
} from '../../../shared/ui';
import {
  formatAiConfidence,
  MAX_RESOLUTION_NOTES_LENGTH,
  resolveReportCategoryDisplay,
} from './maintenanceQuery';

export interface MaintenanceDetailPanelProps {
  report: AdminReportItem | null;
  detail: AdminReportDetail | undefined;
  detailLoading: boolean;
  detailError: ApiError | null;
  onRetryDetail: () => void;
  currentUserId: string | undefined;
  mutating: boolean;
  updating: boolean;
  assigning: boolean;
  mutationError: ApiError | null;
  onSave: (input: {
    status: ReportStatus;
    priority: ReportPriority;
    resolutionNotes?: string;
  }) => void;
  onRequestAssignToMe: () => void;
}

interface DetailRowProps {
  label: string;
  value: string;
}

function DetailRow({ label, value }: DetailRowProps) {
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

function extractFieldIssue(error: ApiError | null, field: string): string | null {
  const detail = error?.details.find((item) => item.field === field);
  return detail ? detail.issue : null;
}

function renderReplyMessage(item: ReportReplyItem): string {
  if (typeof item.message === 'string' && item.message.trim().length > 0) {
    return item.message;
  }
  if (typeof item.body === 'string' && item.body.trim().length > 0) {
    return item.body;
  }
  return JSON.stringify(item);
}

export function MaintenanceDetailPanel({
  report,
  detail,
  detailLoading,
  detailError,
  onRetryDetail,
  currentUserId,
  mutating,
  updating,
  assigning,
  mutationError,
  onSave,
  onRequestAssignToMe,
}: MaintenanceDetailPanelProps) {
  const activeReport = detail && report && detail.id === report.id ? detail : report;

  const [statusDraft, setStatusDraft] = useState<ReportStatus>(
    activeReport?.status ?? REPORT_STATUSES[0],
  );
  const [priorityDraft, setPriorityDraft] = useState<ReportPriority>(
    activeReport?.priority ?? REPORT_PRIORITIES[1],
  );
  const [notesDraft, setNotesDraft] = useState<string>(activeReport?.resolutionNotes ?? '');
  const [notesValidationError, setNotesValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeReport) {
      return;
    }
    setStatusDraft(activeReport.status);
    setPriorityDraft(activeReport.priority);
    setNotesDraft(activeReport.resolutionNotes ?? '');
    setNotesValidationError(null);
  }, [
    activeReport?.id,
    activeReport?.status,
    activeReport?.priority,
    activeReport?.resolutionNotes,
    activeReport,
  ]);

  const responses = useMemo(() => detail?.responses ?? [], [detail?.responses]);

  if (!activeReport) {
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <EmptyState
          title={t('pages.maintenance.selectPromptTitle')}
          description={t('pages.maintenance.selectPromptDescription')}
        />
      </Paper>
    );
  }

  const canUpdate = isCapabilityEnabled('reportsUpdate');
  const canAssign = isCapabilityEnabled('reportsAssign');
  const canReply = isCapabilityEnabled('reportReply');

  const categoryInfo = resolveReportCategoryDisplay(activeReport);
  const assigneeLabel = !activeReport.assignedToId
    ? t('pages.maintenance.unassigned')
    : currentUserId && activeReport.assignedToId === currentUserId
      ? t('pages.maintenance.assignedToYou')
      : t('pages.maintenance.assignedOther');

  const serverNotes = activeReport.resolutionNotes ?? '';
  const isDirty =
    statusDraft !== activeReport.status ||
    priorityDraft !== activeReport.priority ||
    notesDraft !== serverNotes;

  const statusFieldIssue = extractFieldIssue(mutationError, 'status');
  const priorityFieldIssue = extractFieldIssue(mutationError, 'priority');
  const notesFieldIssue =
    notesValidationError ?? extractFieldIssue(mutationError, 'resolutionNotes');

  const handleSaveClick = () => {
    const trimmedNotes = notesDraft.trim();
    if (trimmedNotes.length > MAX_RESOLUTION_NOTES_LENGTH) {
      setNotesValidationError(t('pages.maintenance.resolutionNotesTooLong'));
      return;
    }
    setNotesValidationError(null);

    let resolutionNotesPayload: string | undefined;
    if (trimmedNotes.length > 0) {
      resolutionNotesPayload = trimmedNotes;
    } else if (activeReport.resolutionNotes) {
      resolutionNotesPayload = '';
    }

    onSave({
      status: statusDraft,
      priority: priorityDraft,
      resolutionNotes: resolutionNotesPayload,
    });
  };

  const assignDisabled =
    mutating ||
    !canAssign ||
    !currentUserId ||
    (activeReport.assignedToId === currentUserId && activeReport.status === 'ASSIGNED');

  const saveButton = (
    <Button
      variant="contained"
      disabled={mutating || !canUpdate || !isDirty}
      onClick={handleSaveClick}
      fullWidth
    >
      {updating ? t('pages.maintenance.savingButton') : t('pages.maintenance.saveButton')}
    </Button>
  );

  const assignButton = (
    <Button
      variant="outlined"
      startIcon={<AssignmentIndOutlinedIcon fontSize="small" />}
      disabled={assignDisabled}
      onClick={onRequestAssignToMe}
      fullWidth
    >
      {assigning ? t('pages.maintenance.assigningButton') : t('pages.maintenance.assignToMeButton')}
    </Button>
  );

  const replyField = (
    <TextField
      size="small"
      fullWidth
      disabled={!canReply}
      placeholder={t('pages.maintenance.replyPlaceholder')}
      value=""
      inputProps={{ 'aria-label': t('pages.maintenance.replyPlaceholder') }}
    />
  );

  const replySendButton = (
    <Button variant="outlined" size="small" disabled={!canReply} sx={{ flexShrink: 0 }}>
      {t('pages.maintenance.replySendButton')}
    </Button>
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2 }}
      aria-label={t('pages.maintenance.detailTitle')}
    >
      <Stack spacing={2.25}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              {t('pages.maintenance.detailTitle')}
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {activeReport.title}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              {categoryInfo.underReviewLabel
                ? t('pages.maintenance.categoryFallbackNote', {
                    category: categoryInfo.categoryLabel,
                    aiStatus: categoryInfo.underReviewLabel,
                  })
                : categoryInfo.categoryLabel}
            </Typography>
          </Box>
          <Stack direction="row" spacing={0.75} flexShrink={0}>
            <StatusChip
              status={activeReport.priority}
              label={translateEnum('ReportPriority', activeReport.priority)}
            />
            <StatusChip
              status={activeReport.status}
              label={translateEnum('ReportStatus', activeReport.status)}
            />
          </Stack>
        </Stack>

        <Divider />

        <Box>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
            {t('pages.maintenance.descriptionLabel')}
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
            {activeReport.description}
          </Typography>
        </Box>

        <Stack spacing={1}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.maintenance.photoTitle')}
          </Typography>
          {activeReport.photoUrl ? (
            <ProtectedImage
              src={activeReport.photoUrl}
              alt={t('pages.maintenance.photoAlt')}
              height={200}
            />
          ) : (
            <Box
              sx={{
                borderRadius: 2,
                border: 1,
                borderColor: 'divider',
                bgcolor: 'action.hover',
                py: 2.5,
                px: 2,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.75,
                color: 'text.secondary',
              }}
            >
              <ImageNotSupportedOutlinedIcon fontSize="small" />
              <Typography variant="caption">{t('pages.maintenance.noPhotoAttached')}</Typography>
            </Box>
          )}
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.maintenance.reporterTitle')}
          </Typography>
          <DetailRow
            label={t('pages.maintenance.reporterNameLabel')}
            value={activeReport.reporter?.fullName ?? '—'}
          />
          <DetailRow
            label={t('pages.maintenance.reporterPhoneLabel')}
            value={
              activeReport.reporter?.phoneNumber
                ? formatPhone(activeReport.reporter.phoneNumber)
                : '—'
            }
          />
          <DetailRow label={t('pages.maintenance.assigneeLabel')} value={assigneeLabel} />
          <DetailRow
            label={t('pages.maintenance.createdLabel')}
            value={formatDateTime(activeReport.createdAt)}
          />
        </Stack>

        <Divider />

        <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2, bgcolor: 'background.default' }}>
          <Stack spacing={1.25}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2" fontWeight={600}>
                {t('pages.maintenance.aiBlockTitle')}
              </Typography>
              <StatusChip
                status={activeReport.aiStatus}
                label={translateEnum('AiStatus', activeReport.aiStatus)}
              />
            </Stack>
            <Grid container spacing={1.5}>
              <Grid item xs={6} sm={4}>
                <DetailRow
                  label={t('pages.maintenance.aiCategoryLabel')}
                  value={
                    activeReport.aiCategory
                      ? translateEnum('ReportCategory', activeReport.aiCategory)
                      : '—'
                  }
                />
              </Grid>
              <Grid item xs={6} sm={4}>
                <DetailRow
                  label={t('pages.maintenance.aiPriorityLabel')}
                  value={
                    activeReport.aiPriority
                      ? translateEnum('ReportPriority', activeReport.aiPriority)
                      : '—'
                  }
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <DetailRow
                  label={t('pages.maintenance.aiConfidenceLabel')}
                  value={formatAiConfidence(activeReport.aiConfidence)}
                />
              </Grid>
            </Grid>
            <DetailRow
              label={t('pages.maintenance.aiReasonLabel')}
              value={activeReport.aiReason ?? '—'}
            />
            {activeReport.aiSuggestion && activeReport.aiSuggestion.trim().length > 0 ? (
              <DetailRow
                label={t('pages.maintenance.aiSuggestionLabel')}
                value={activeReport.aiSuggestion}
              />
            ) : null}
          </Stack>
        </Paper>

        <Divider />

        <Stack spacing={1.5}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.maintenance.actionsTitle')}
          </Typography>

          <FormControl size="small" fullWidth error={Boolean(statusFieldIssue)} disabled={mutating}>
            <InputLabel id="report-status-select-label">
              {t('pages.maintenance.statusField')}
            </InputLabel>
            <Select
              labelId="report-status-select-label"
              label={t('pages.maintenance.statusField')}
              value={statusDraft}
              onChange={(event) => setStatusDraft(event.target.value as ReportStatus)}
            >
              {REPORT_STATUSES.map((statusOption) => (
                <MenuItem key={statusOption} value={statusOption}>
                  {translateEnum('ReportStatus', statusOption)}
                </MenuItem>
              ))}
            </Select>
            {statusFieldIssue ? <FormHelperText>{statusFieldIssue}</FormHelperText> : null}
          </FormControl>

          <FormControl
            size="small"
            fullWidth
            error={Boolean(priorityFieldIssue)}
            disabled={mutating}
          >
            <InputLabel id="report-priority-select-label">
              {t('pages.maintenance.priorityField')}
            </InputLabel>
            <Select
              labelId="report-priority-select-label"
              label={t('pages.maintenance.priorityField')}
              value={priorityDraft}
              onChange={(event) => setPriorityDraft(event.target.value as ReportPriority)}
            >
              {REPORT_PRIORITIES.map((priorityOption) => (
                <MenuItem key={priorityOption} value={priorityOption}>
                  {translateEnum('ReportPriority', priorityOption)}
                </MenuItem>
              ))}
            </Select>
            {priorityFieldIssue ? <FormHelperText>{priorityFieldIssue}</FormHelperText> : null}
          </FormControl>

          <TextField
            size="small"
            fullWidth
            multiline
            minRows={2}
            maxRows={5}
            label={t('pages.maintenance.resolutionNotesLabel')}
            placeholder={t('pages.maintenance.resolutionNotesPlaceholder')}
            value={notesDraft}
            disabled={mutating || !canUpdate}
            error={Boolean(notesFieldIssue)}
            helperText={
              notesFieldIssue ??
              t('pages.maintenance.resolutionNotesCharCount', { count: notesDraft.trim().length })
            }
            onChange={(event) => {
              setNotesDraft(event.target.value);
              if (notesValidationError) {
                setNotesValidationError(null);
              }
            }}
          />

          <Stack direction="row" spacing={1.25}>
            {canUpdate ? (
              saveButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{saveButton}</NotAvailable>
            )}
            {canAssign ? (
              assignButton
            ) : (
              <NotAvailable reason={t('common.notAvailableYet')}>{assignButton}</NotAvailable>
            )}
          </Stack>
        </Stack>

        <Divider />

        <Stack spacing={1.25}>
          <Typography variant="subtitle2" fontWeight={600}>
            {t('pages.maintenance.responsesTitle')}
          </Typography>

          {detailLoading && !detail ? (
            <LoadingState />
          ) : detailError && !detail ? (
            <ErrorState
              message={t(getErrorMessageKey(detailError.code))}
              onRetry={onRetryDetail}
              retryLabel={t('common.retry')}
            />
          ) : responses.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('pages.maintenance.responsesEmpty')}
            </Typography>
          ) : (
            <Stack spacing={1}>
              {responses.map((item, idx) => (
                <Paper
                  key={item.id ?? `response-${idx}`}
                  variant="outlined"
                  sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'background.default' }}
                >
                  <Stack spacing={0.5}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" fontWeight={600}>
                        {item.author?.fullName ??
                          (item.isAdminResponse
                            ? t('pages.maintenance.responseAdminTag')
                            : t('pages.maintenance.responseResidentTag'))}
                      </Typography>
                      {item.createdAt ? (
                        <Typography variant="caption" color="text.secondary">
                          {formatDateTime(item.createdAt)}
                        </Typography>
                      ) : null}
                    </Stack>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {renderReplyMessage(item)}
                    </Typography>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}

          {canReply ? null : (
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ flex: 1, minWidth: 0, '& > span': { width: '100%' } }}>
                <NotAvailable reason={t('common.notAvailableYet')}>{replyField}</NotAvailable>
              </Box>
              <NotAvailable reason={t('common.notAvailableYet')}>{replySendButton}</NotAvailable>
            </Stack>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
