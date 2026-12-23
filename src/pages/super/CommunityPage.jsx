import { useState } from "react";
import { TableRow, TableCell, Typography } from "@mui/material";
import CondoDrilldown from "./CondoDrilldown";
import StatusChip from "../../components/common/StatusChip";
import { api } from "../../api/axios";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDateTime } from "../../utils/format";

export default function CommunityPage() {
  const { t } = useLanguage();
  const [tab, setTab] = useState("rooms");

  const fetchRooms = (condoId) =>
    api.get("/rooms", { params: { condoId, page: 1, limit: 100 } });
  const fetchLost = (condoId) =>
    api.get("/lost-found", { params: { condoId, page: 1, limit: 100 } });

  return (
    <div>
      {/* Simple toggle above the drilldown */}
      <div style={{ padding: "8px 16px" }}>
        <button
          onClick={() => setTab("rooms")}
          style={{
            marginRight: 8,
            padding: "6px 12px",
            fontWeight: 700,
            background: tab === "rooms" ? "#E0A82E" : "transparent",
            color: tab === "rooms" ? "#16191F" : "inherit",
            border: "1px solid #E0A82E",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          Room Listings
        </button>
        <button
          onClick={() => setTab("lostfound")}
          style={{
            padding: "6px 12px",
            fontWeight: 700,
            background: tab === "lostfound" ? "#E0A82E" : "transparent",
            color: tab === "lostfound" ? "#16191F" : "inherit",
            border: "1px solid #E0A82E",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          Lost & Found
        </button>
      </div>

      {tab === "rooms" ? (
        <CondoDrilldown
          titleKey="community"
          section="community"
          columns={["Title", "Model", t("price"), "Block / Floor", t("status")]}
          fetchForCondo={fetchRooms}
          summaryFields={[{ key: "totalResidents", label: "Listings" }]}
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
          summaryFields={[{ key: "totalResidents", label: "Items" }]}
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