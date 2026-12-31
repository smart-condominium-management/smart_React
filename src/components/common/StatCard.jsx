import { Card, CardContent, Typography, Skeleton } from "@mui/material";

export default function StatCard({ label, value, loading = false }) {
  return (
    <Card sx={{ borderRadius: "20px" }}>
      <CardContent sx={{ py: 2.2, px: 2.5 }}>
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", fontSize: 12, display: "block", mb: 0.8 }}
        >
          {label}
        </Typography>
        {loading ? (
          <Skeleton variant="text" width={80} height={38} />
        ) : (
          <Typography
            sx={{
              fontSize: 26,
              fontWeight: 800,
              color: "primary.main",
              lineHeight: 1.1,
            }}
          >
            {value}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}