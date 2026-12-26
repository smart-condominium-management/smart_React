import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { t, translateEnum } from '../../../i18n';
import {
  AdminReportDetailSchema,
  AdminReportItemSchema,
  apiClient,
  queryKeys,
  unwrapList,
  validateBoundary,
  type AdminReportDetail,
  type AdminReportItem,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';
import type { ReportPriority, ReportStatus } from '../../../shared/enums';

export const REPORTS_PAGE_LIMIT = 20;
export const REPORTS_POLL_INTERVAL_MS = 60_000;
export const MAX_RESOLUTION_NOTES_LENGTH = 1000;

export type ReportStatusTab = 'ALL' | 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED';

export function formatAiConfidence(confidence: number | null | undefined): string {
  if (confidence === null || confidence === undefined || Number.isNaN(confidence)) {
    return '—';
  }
  const percent = confidence <= 1 ? Math.round(confidence * 100) : Math.round(confidence);
  return t('pages.maintenance.confidenceValue', { percent });
}

export function resolveReportCategoryDisplay(report: AdminReportItem): {
  categoryLabel: string;
  underReviewLabel: string | null;
} {
  if (report.category === 'OTHER' && report.aiStatus === 'FALLBACK') {
    const suggested = report.aiCategory ?? report.category;
    return {
      categoryLabel: translateEnum('ReportCategory', suggested),
      underReviewLabel: translateEnum('AiStatus', report.aiStatus),
    };
  }
  return {
    categoryLabel: translateEnum('ReportCategory', report.category),
    underReviewLabel: null,
  };
}

export async function fetchReportsList(
  statusTab: ReportStatusTab,
  page: number,
  limit = REPORTS_PAGE_LIMIT,
): Promise<UnwrappedList<AdminReportItem>> {
  const params: Record<string, string | number> = { page, limit };
  if (statusTab !== 'ALL') {
    params.status = statusTab;
  }
  const response = await apiClient.get('/admin/reports', { params });
  return unwrapList(response.data, AdminReportItemSchema, 'GET /admin/reports');
}

export function useReportsQuery(statusTab: ReportStatusTab, page: number) {
  return useQuery({
    queryKey: [...queryKeys.reports, 'list', statusTab, page, REPORTS_PAGE_LIMIT] as const,
    queryFn: () => fetchReportsList(statusTab, page, REPORTS_PAGE_LIMIT),
    enabled: isCapabilityEnabled('reportsList'),
    refetchOnWindowFocus: true,
    refetchInterval: REPORTS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useReportDetailQuery(reportId: string | null) {
  return useQuery({
    queryKey: [...queryKeys.reports, 'detail', reportId] as const,
    queryFn: async (): Promise<AdminReportDetail> => {
      const response = await apiClient.get(`/admin/reports/${reportId}`);
      return validateBoundary('GET /admin/reports/:id', AdminReportDetailSchema, response.data);
    },
    enabled: Boolean(reportId) && isCapabilityEnabled('reportsDetail'),
    refetchOnWindowFocus: true,
  });
}

export interface UpdateReportVariables {
  reportId: string;
  status: ReportStatus;
  priority: ReportPriority;
  resolutionNotes?: string;
  currentAssignedToId: string | null | undefined;
}

export function useUpdateReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reportId,
      status,
      priority,
      resolutionNotes,
      currentAssignedToId,
    }: UpdateReportVariables): Promise<AdminReportItem> => {
      // Backend reassigns to caller if assignedToId is omitted; preserve current non-null assignee.
      const payload: {
        status: ReportStatus;
        priority: ReportPriority;
        resolutionNotes?: string;
        assignedToId?: string;
      } = {
        status,
        priority,
      };
      if (resolutionNotes !== undefined) {
        payload.resolutionNotes = resolutionNotes;
      }
      if (currentAssignedToId) {
        payload.assignedToId = currentAssignedToId;
      }

      const response = await apiClient.patch(`/admin/reports/${reportId}`, payload);
      return validateBoundary('PATCH /admin/reports/:id', AdminReportItemSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.reports }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface AssignReportVariables {
  reportId: string;
  assignedToId: string;
  priority?: ReportPriority;
}

export function useAssignReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reportId,
      assignedToId,
      priority,
    }: AssignReportVariables): Promise<AdminReportItem> => {
      const payload: { assignedToId: string; priority?: ReportPriority } = { assignedToId };
      if (priority) {
        payload.priority = priority;
      }
      const response = await apiClient.post(`/admin/reports/${reportId}/assign`, payload);
      return validateBoundary(
        'POST /admin/reports/:id/assign',
        AdminReportItemSchema,
        response.data,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.reports }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
