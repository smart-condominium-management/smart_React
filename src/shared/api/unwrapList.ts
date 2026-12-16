import { z } from 'zod';

export const PaginationMetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});
export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

export interface UnwrappedList<T> {
  items: T[];
  meta: PaginationMeta | null;
}

/**
 * Normalizes both paginated envelopes (`{ data, meta }`) and plain arrays (`[...]`)
 * returned by the backend into a uniform `{ items, meta }` shape.
 */
export function unwrapList<T>(
  payload: unknown,
  itemSchema?: z.ZodType<T>,
  endpoint = 'list',
): UnwrappedList<T> {
  if (Array.isArray(payload)) {
    const items = itemSchema
      ? payload.map((row, idx) => validateBoundary(`${endpoint}[${idx}]`, itemSchema, row))
      : (payload as T[]);
    return { items, meta: null };
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data: unknown; meta?: unknown };
    const rawData = Array.isArray(envelope.data) ? envelope.data : [];
    const items = itemSchema
      ? rawData.map((row, idx) => validateBoundary(`${endpoint}.data[${idx}]`, itemSchema, row))
      : (rawData as T[]);
    const metaParsed = PaginationMetaSchema.safeParse(envelope.meta);
    if (!metaParsed.success && import.meta.env.DEV && envelope.meta !== undefined) {
      logSchemaMismatch(`${endpoint}.meta`, metaParsed.error);
    }
    return {
      items,
      meta: metaParsed.success ? metaParsed.data : null,
    };
  }

  if (import.meta.env.DEV) {
    console.warn(`[API schema mismatch] ${endpoint}: expected array or { data, meta }`);
  }
  return { items: [], meta: null };
}

function logSchemaMismatch(endpoint: string, error: z.ZodError): void {
  const fields = error.issues.map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`);
  console.warn(`[API schema mismatch] ${endpoint}`, fields);
}

/**
 * Validates an API response at the boundary without crashing the screen.
 * In development, logs field-level mismatches with the endpoint name.
 */
export function validateBoundary<T>(endpoint: string, schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (parsed.success) {
    return parsed.data;
  }
  if (import.meta.env.DEV) {
    logSchemaMismatch(endpoint, parsed.error);
  }
  return data as T;
}
