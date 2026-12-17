import {
  Box,
  Pagination,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import type { KeyboardEvent, ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';

export interface DataTableColumn<T> {
  id: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  noWrap?: boolean;
  minWidth?: number | string;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  loadingMessage?: string;
  wakingMessage?: string;
  errorMessage?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
  emptyTitle: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  selectedRowId?: string | null;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  loadingMessage,
  wakingMessage,
  errorMessage,
  onRetry,
  retryLabel,
  emptyTitle,
  emptyDescription,
  onRowClick,
  selectedRowId,
  page,
  totalPages,
  onPageChange,
}: DataTableProps<T>) {
  if (loading) {
    return <LoadingState message={loadingMessage} wakingMessage={wakingMessage} />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={onRetry} retryLabel={retryLabel} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: T) => {
    if (!onRowClick) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick(row);
    }
  };

  return (
    <Box>
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="medium">
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  align={col.align ?? 'left'}
                  sx={{
                    fontWeight: 600,
                    px: 1.5,
                    ...(col.noWrap ? { whiteSpace: 'nowrap' } : {}),
                    ...(col.minWidth !== undefined ? { minWidth: col.minWidth } : {}),
                  }}
                >
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const id = getRowId(row);
              const isSelected = selectedRowId === id;
              return (
                <TableRow
                  key={id}
                  hover={Boolean(onRowClick)}
                  selected={isSelected}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? (e) => handleKeyDown(e, row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  sx={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {columns.map((col) => (
                    <TableCell
                      key={col.id}
                      align={col.align ?? 'left'}
                      sx={{
                        px: 1.5,
                        ...(col.noWrap ? { whiteSpace: 'nowrap' } : {}),
                        ...(col.minWidth !== undefined ? { minWidth: col.minWidth } : {}),
                      }}
                    >
                      {col.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {page !== undefined && totalPages !== undefined && totalPages > 1 && onPageChange ? (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
          <Pagination
            page={page}
            count={totalPages}
            onChange={(_e, nextPage) => onPageChange(nextPage)}
            color="primary"
          />
        </Box>
      ) : null}
    </Box>
  );
}
