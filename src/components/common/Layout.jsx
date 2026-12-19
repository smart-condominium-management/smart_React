import { useEffect, useState } from "react";
import { Box, Drawer, IconButton, useMediaQuery } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { superApi } from "../../api/super.api";

const DRAWER_WIDTH = 260;

export default function Layout({ title, subtitle, counts, condoName, children }) {
  const [open, setOpen] = useState(false);
  const [liveCounts, setLiveCounts] = useState(counts || {});
  const isMobile = useMediaQuery("(max-width:900px)");

  // Keep counts prop in sync if page passes explicit counts
  useEffect(() => {
    if (counts) setLiveCounts((c) => ({ ...c, ...counts }));
  }, [counts]);

  // Silent background poll every 60s so badges stay fresh
  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await superApi.dashboard();
        const d = res.data || {};
        if (!active) return;
        setLiveCounts((c) => ({
          ...c,
          pendingPayments: d.pendingPayments ?? d.openPayments ?? d.pendingCount ?? c.pendingPayments,
          pendingPromotions: d.pendingPromotions ?? c.pendingPromotions,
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
      {/* Desktop sidebar */}
      {!isMobile && (
        <Sidebar counts={liveCounts} subtitle={condoName} />
      )}

      {/* Mobile drawer */}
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