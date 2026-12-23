import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

export default function IddirPage() {
  const { t } = useLanguage();

  const fetchForCondo = (condoId) =>
    superApi.listCondoIddirs(condoId, { page: 1, limit: 100 });

  return (
    <CondoDrilldown
      titleKey="iddir"
      section="iddir"
      columns={[t("name"), "Monthly Contribution", "Members", "Claims", t("status")]}
      fetchForCondo={fetchForCondo}
      summaryFields={[{ key: "totalGroups", label: "Total groups" }]}
      emptyDetailText="No Iddir groups for this condominium."
      renderRow={(i) => (
        <TableRow key={i.id} hover>
          <TableCell>
            <Typography variant="body2" fontWeight={600}>
              {i.name || "—"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {i.description || ""}
            </Typography>
          </TableCell>
          <TableCell>{formatMoney(i.monthlyContribution)}</TableCell>
          <TableCell>
            <Chip size="small" label={i.memberCount ?? i._count?.members ?? 0} />
          </TableCell>
          <TableCell>
            <Chip size="small" label={i.claimCount ?? i._count?.claims ?? 0} />
          </TableCell>
          <TableCell>
            <StatusChip status={i.status} />
          </TableCell>
        </TableRow>
      )}
    />
  );
}