import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Alert,
  CircularProgress,
  Box,
  Button,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useLanguage } from "../../context/LanguageContext";

export default function MonitorTable({
  columns,
  rows,
  loading,
  error,
  onRefresh,
  endpointHint,
  emptyText,
  renderRow,
}) {
  const { t } = useLanguage();

  return (
    <Box>
      {onRefresh && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
          <Button
            onClick={onRefresh}
            startIcon={<RefreshIcon />}
            variant="outlined"
            size="small"
          >
            {t("refresh")}
          </Button>
        </Box>
      )}

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
          {endpointHint && (
            <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
              {t("endpointTried")}: <code>{endpointHint}</code>
            </Typography>
          )}
        </Alert>
      )}

      <Card sx={{ borderRadius: 2.5 }}>
        <CardContent>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {columns.map((c) => (
                    <TableCell key={c.key || c}>{c.label || c}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        {emptyText || t("noRecordsFound")}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row, idx) => renderRow(row, idx))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}