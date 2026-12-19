import { useEffect, useState } from "react";
import { Card, CardContent, Tabs, Tab, TableRow, TableCell, Typography } from "@mui/material";
import Layout from "../../components/common/Layout";
import MonitorTable from "../../components/common/MonitorTable";
import StatusChip from "../../components/common/StatusChip";
import { superApi } from "../../api/super.api";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney, formatDateTime } from "../../utils/format";

export default function CommunityPage() {
  const { t } = useLanguage();
  const [tab, setTab] = useState("rooms");

  const [rooms, setRooms] = useState([]);
  const [roomLoading, setRoomLoading] = useState(true);
  const [roomError, setRoomError] = useState("");

  const [items, setItems] = useState([]);
  const [itemLoading, setItemLoading] = useState(true);
  const [itemError, setItemError] = useState("");

  async function loadRooms() {
    setRoomLoading(true);
    setRoomError("");
    try {
      const res = await superApi.listRooms({ page: 1, limit: 20 });
      setRooms(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (err) {
      setRoomError(err.message || t("couldNotLoadRooms"));
    } finally {
      setRoomLoading(false);
    }
  }

  async function loadItems() {
    setItemLoading(true);
    setItemError("");
    try {
      const res = await superApi.listLostFound({ page: 1, limit: 20 });
      setItems(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (err) {
      setItemError(err.message || t("couldNotLoadLostFound"));
    } finally {
      setItemLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "rooms") loadRooms();
    else loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  return (
    <Layout title={t("community")} subtitle={t("tagline")}>
      <Card sx={{ borderRadius: 2.5, mb: 2 }}>
        <CardContent sx={{ py: 0.5 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab value="rooms" label={t("roomListings")} sx={{ fontWeight: 600 }} />
            <Tab value="lostfound" label={t("lostAndFound")} sx={{ fontWeight: 600 }} />
          </Tabs>
        </CardContent>
      </Card>

      {tab === "rooms" ? (
        <MonitorTable
          columns={[
            t("title"),
            t("model"),
            t("price"),
            t("blockFloor"),
            t("contact"),
            t("status"),
          ]}
          rows={rooms}
          loading={roomLoading}
          error={roomError}
          onRefresh={loadRooms}
          endpointHint="GET /api/v1/rooms"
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
              <TableCell>{r.contactPhone || "—"}</TableCell>
              <TableCell><StatusChip status={r.status} /></TableCell>
            </TableRow>
          )}
        />
      ) : (
        <MonitorTable
          columns={[
            t("title"),
            t("type"),
            t("category"),
            t("location"),
            t("date"),
            t("status"),
          ]}
          rows={items}
          loading={itemLoading}
          error={itemError}
          onRefresh={loadItems}
          endpointHint="GET /api/v1/lost-found"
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
              <TableCell><StatusChip status={it.status} /></TableCell>
            </TableRow>
          )}
        />
      )}
    </Layout>
  );
}