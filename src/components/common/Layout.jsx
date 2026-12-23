import { useEffect, useState } from "react";
import { Box, Drawer, useMediaQuery } from "@mui/material";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { superApi } from "../../api/super.api";

export default function Layout({ title, subtitle, counts, condoName, children }) {
  const [open, setOpen] = useState(false);
  const [liveCounts, setLiveCounts] = useState(counts || {});
  const isMobile = useMediaQuery("(max-width:900px)");

  useEffect(() => {
    if (counts) setLiveCounts((c) => ({ ...c, ...counts }));
  }, [counts]);

  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await superApi.dashboard();
        const d = res.data || {};
        if (!active) return;

        // Only promote `pendingPromotions` from dashboard.
        // For `pendingPayments` we fetch realistic count from `/super/payments?status=PENDING`
        let pendingPay = 0;
        try {
          const payRes = await superApi.listSuperPayments({
            page: 1,
            limit: 1,
            status: "PENDING",
          });
          pendingPay =
            payRes.data?.meta?.total ??
            (Array.isArray(payRes.data?.data) ? payRes.data.data.length : 0) ??
            0;
        } catch {
          pendingPay = d.pendingPayments ?? d.openPayments ?? 0;
        }

        setLiveCounts((c) => ({
          ...c,
          pendingPayments: pendingPay,
          pendingPromotions: d.pendingPromotions ?? c.pendingPromotions ?? 0,
        }));
      } catch {
        // ignore background errors
      }
    }
    poll();
    const id = setInterval(poll, 60000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      {!isMobile && (
        <Sidebar counts={liveCounts} subtitle={condoName} />
      )}

      {isMobile && (
        <Drawer open={open} onClose={() => setOpen(false)}>
          <Sidebar
            counts={liveCounts}
            subtitle={condoName}
            onNavigate={() => setOpen(false)}
          />
        </Drawer>
      )}

      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <Topbar
          title={title}
          subtitle={subtitle}
          onMenu={isMobile ? () => setOpen(true) : undefined}
        />
        <Box sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>{children}</Box>
      </Box>
    </Box>
  );
}