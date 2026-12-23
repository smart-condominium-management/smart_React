import { TableRow, TableCell, Typography, Chip } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

export default function EqubPage() {
  const { t } = useLanguage();

  const fetchForCondo = (condoId) =>
    superApi.listCondoEqubs(condoId, { page: 1, limit: 100 });

  return (
    <CondoDrilldown
      titleKey="equb"
      section="equb"
      columns={[t("name"), "Contribution", "Cycle (days)", "Members", t("status")]}
      fetchForCondo={fetchForCondo}
      summaryFields={[{ key: "totalGroups", label: "Total groups" }]}
      emptyDetailText="No Equb groups for this condominium."
      renderRow={(e) => (
        <TableRow key={e.id} hover>
          <TableCell>
            <Typography variant="body2" fontWeight={600}>
              {e.nameEn || e.name || "—"}
            </Typography>
          </TableCell>
          <TableCell>{formatMoney(e.contributionAmount)}</TableCell>
          <TableCell>{e.cycleDays ?? "—"}</TableCell>
          <TableCell>
            <Chip
              size="small"
              label={`${e.memberCount ?? e._count?.members ?? 0} / ${e.maxMembers ?? "—"}`}
            />
          </TableCell>
          <TableCell>
            <StatusChip status={e.status} />
          </TableCell>
        </TableRow>
      )}
    />
  );
}