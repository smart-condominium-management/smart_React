import { useState } from "react";
import { Button, TableRow, TableCell, Typography } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDateTime } from "../../utils/format";

export default function CommunityPage() {
  const { t } = useLanguage();
  const [tab, setTab] = useState("rooms");

  const fetchRooms = (condoId) =>
    superApi.listCondoRooms(condoId, { page: 1, limit: 100 });
  const fetchLost = (condoId) =>
    superApi.listCondoLostFound(condoId, { page: 1, limit: 100 });

  return (
    <div>
      <div style={{ padding: "8px 16px" }}>
        <Button
          onClick={() => setTab("rooms")}
          variant={tab === "rooms" ? "contained" : "outlined"}
          sx={{
            mr: 1,
            px: 1.5,
            py: 0.75,
            fontWeight: 700,
            color: tab === "rooms" ? "primary.contrastText" : "text.primary",
            borderColor: "primary.main",
          }}
        >
          Room Listings
        </Button>
        <Button
          onClick={() => setTab("lostfound")}
          variant={tab === "lostfound" ? "contained" : "outlined"}
          sx={{
            px: 1.5,
            py: 0.75,
            fontWeight: 700,
            color: tab === "lostfound" ? "primary.contrastText" : "text.primary",
            borderColor: "primary.main",
          }}
        >
          Lost & Found
        </Button>
      </div>

      {tab === "rooms" ? (
        <CondoDrilldown
          titleKey="community"
          section="community"
          columns={["Title", "Model", t("price"), "Block / Floor", t("status")]}
          fetchForCondo={fetchRooms}
          summaryFields={[{ key: "totalGroups", label: "Listings" }]}
          emptyDetailText="No room listings for this condominium."
          renderRow={(r) => (
            <TableRow key={r.id} hover>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {r.titleEn || r.title || "—"}
                </Typography>
              </TableCell>
              <TableCell>{r.model || "—"}</TableCell>
              <TableCell>{formatMoney(r.price)}</TableCell>
              <TableCell>
                {[r.blockName, r.floorNo].filter(Boolean).join(" · ") || "—"}
              </TableCell>
              <TableCell>
                <StatusChip status={r.status} />
              </TableCell>
            </TableRow>
          )}
        />
      ) : (
        <CondoDrilldown
          titleKey="community"
          section="community"
          columns={["Title", "Type", "Category", "Location", "Date", t("status")]}
          fetchForCondo={fetchLost}
          summaryFields={[{ key: "totalGroups", label: "Items" }]}
          emptyDetailText="No lost & found items for this condominium."
          renderRow={(it) => (
            <TableRow key={it.id} hover>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {it.titleEn || it.title || "—"}
                </Typography>
              </TableCell>
              <TableCell>{it.type || "—"}</TableCell>
              <TableCell>{it.category || "—"}</TableCell>
              <TableCell>{it.location || "—"}</TableCell>
              <TableCell>{formatDateTime(it.dateLostFound)}</TableCell>
              <TableCell>
                <StatusChip status={it.status} />
              </TableCell>
            </TableRow>
          )}
        />
      )}
    </div>
  );
}