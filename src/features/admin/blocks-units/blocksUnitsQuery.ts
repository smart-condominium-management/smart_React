import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AdminBlockItemSchema,
  AdminUnitItemSchema,
  apiClient,
  CreateBlockResponseSchema,
  CreateUnitResponseSchema,
  queryKeys,
  unwrapList,
  validateBoundary,
  type AdminBlockItem,
  type AdminUnitItem,
  type CreateBlockResponse,
  type CreateUnitResponse,
  type UnwrappedList,
} from '../../../shared/api';
import { isCapabilityEnabled } from '../../../shared/capabilities';

export const BLOCKS_PAGE_LIMIT = 50;
export const UNITS_PAGE_LIMIT = 50;

export interface FloorUnitGroup {
  floorNo: number;
  units: AdminUnitItem[];
}

export function groupUnitsByFloor(units: readonly AdminUnitItem[]): FloorUnitGroup[] {
  const byFloor = new Map<number, AdminUnitItem[]>();
  for (const unit of units) {
    const existing = byFloor.get(unit.floorNo);
    if (existing) {
      existing.push(unit);
    } else {
      byFloor.set(unit.floorNo, [unit]);
    }
  }

  return Array.from(byFloor.entries())
    .sort(([floorA], [floorB]) => floorA - floorB)
    .map(([floorNo, floorUnits]) => ({
      floorNo,
      units: [...floorUnits].sort((a, b) =>
        a.unitNo.localeCompare(b.unitNo, undefined, { numeric: true }),
      ),
    }));
}

export async function fetchBlocksList(
  page: number,
  limit = BLOCKS_PAGE_LIMIT,
): Promise<UnwrappedList<AdminBlockItem>> {
  const response = await apiClient.get('/admin/blocks', {
    params: { page, limit },
  });
  return unwrapList(response.data, AdminBlockItemSchema, 'GET /admin/blocks');
}

export function useBlocksQuery(page: number) {
  return useQuery({
    queryKey: [...queryKeys.blocks, 'list', page, BLOCKS_PAGE_LIMIT] as const,
    queryFn: () => fetchBlocksList(page, BLOCKS_PAGE_LIMIT),
    enabled: isCapabilityEnabled('blocksList'),
    refetchOnWindowFocus: true,
  });
}

export async function fetchAllBlockUnits(blockId: string): Promise<AdminUnitItem[]> {
  const allItems: AdminUnitItem[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await apiClient.get('/admin/units', {
      params: { blockId, page, limit: UNITS_PAGE_LIMIT },
    });
    const unwrapped = unwrapList(response.data, AdminUnitItemSchema, 'GET /admin/units');
    allItems.push(...unwrapped.items);
    totalPages = unwrapped.meta?.totalPages ?? 1;
    page += 1;
  } while (page <= totalPages);

  return allItems;
}

export function useBlockUnitsQuery(blockId: string | null) {
  return useQuery({
    queryKey: [...queryKeys.units, 'by-block', blockId] as const,
    queryFn: () => fetchAllBlockUnits(blockId as string),
    enabled: Boolean(blockId) && isCapabilityEnabled('unitsList'),
    refetchOnWindowFocus: true,
  });
}

export interface CreateBlockInput {
  name: string;
  floors?: number;
}

export function useCreateBlockMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateBlockInput): Promise<CreateBlockResponse> => {
      const response = await apiClient.post('/admin/blocks', input);
      return validateBoundary('POST /admin/blocks', CreateBlockResponseSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.blocks }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}

export interface CreateUnitInput {
  blockId: string;
  floorNo: number;
  unitNo: string;
}

export function useCreateUnitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateUnitInput): Promise<CreateUnitResponse> => {
      const response = await apiClient.post('/admin/units', input);
      return validateBoundary('POST /admin/units', CreateUnitResponseSchema, response.data);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.units }),
        queryClient.invalidateQueries({ queryKey: queryKeys.blocks }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ]);
    },
  });
}
