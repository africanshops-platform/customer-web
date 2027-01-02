import { useState } from "react";
import { motion } from "framer-motion";
import { styled } from "@mui/material/styles";
import FusePageSimple from "@fuse/core/FusePageSimple";
import FuseLoading from "@fuse/core/FuseLoading";
import NavLinkAdapter from "@fuse/core/NavLinkAdapter";
import { Box, Typography, Button } from "@mui/material";
import { ReportProblemRounded, ChevronRight } from "@mui/icons-material";
import { useGetMyDisputes } from "app/configs/data/server-calls/auth/userapp/a_disputes/useDisputesRepo";
import PillSwitch from "../shared-directory/PillSwitch";
import { Pill } from "./ComplaintParts";
import { pillOf, titleOf } from "./complaintModel";

const Root = styled(FusePageSimple)(({ theme }) => ({
  "& .FusePageSimple-header": {
    backgroundColor: theme.palette.background.paper,
  },
  "& .FusePageSimple-content": {
    backgroundColor: "#f9fafb",
  },
}));

function DisputeCard({ dispute, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
    >
      <Box
        component={NavLinkAdapter}
        to={`/disputes/user/my-disputes/${dispute.id}/view`}
        className="flex items-center justify-between gap-16 p-20 rounded-2xl bg-white transition-all"
        sx={{
          textDecoration: "none",
          color: "inherit",
          border: "1px solid rgba(229, 231, 235, 1)",
          boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.05)",
          "&:hover": { boxShadow: "0 8px 20px -6px rgba(234, 88, 12, 0.25)", borderColor: "rgba(249,115,22,0.35)" },
        }}
      >
        <div className="flex items-center gap-16 min-w-0">
          <div
            className="w-44 h-44 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: dispute.image ? `url("${dispute.image}") center/cover` : "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" }}
          >
            {dispute.image ? null : <ReportProblemRounded sx={{ color: "white", fontSize: 22 }} />}
          </div>
          <div className="min-w-0">
            <Typography className="font-bold truncate">{titleOf(dispute).name}</Typography>
            <Typography variant="caption" color="text.secondary" className="truncate block">
              {[titleOf(dispute).reason, dispute.merchantName].filter(Boolean).join(" · ")} · {new Date(dispute.updatedAt).toLocaleDateString()}
            </Typography>
          </div>
        </div>
        <div className="flex items-center gap-8 shrink-0">
          <Pill {...pillOf(dispute.stage)} />
          <ChevronRight sx={{ color: "#d1d5db" }} />
        </div>
      </Box>
    </motion.div>
  );
}

function MyDisputesPage() {
  const [page, setPage] = useState(1);
  const [group, setGroup] = useState("open");

  const { data, isLoading, isError, refetch } = useGetMyDisputes({ page, limit: 20, group });
  const items = data?.data?.items ?? [];
  const totalPages = data?.data?.totalPages ?? 1;
  const { openCount, decidedCount } = data?.data ?? {};
  const none = !openCount && !decidedCount;

  return (
    <Root
      header={
        <div className="w-full px-16 md:px-24 py-24">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-6 md:p-24 relative overflow-hidden mb-16"
            style={{ background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" }}
          >
            <div className="absolute inset-0 opacity-10">
              <div className="absolute w-56 h-56 rounded-full -top-16 -right-16" style={{ background: "rgba(255,255,255,0.3)" }} />
              <div className="absolute w-40 h-40 rounded-full -bottom-10 left-1/3" style={{ background: "rgba(255,255,255,0.2)" }} />
            </div>
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-16">
              <div>
                <Typography className="text-24 font-extrabold text-white tracking-tight">My complaints</Typography>
                <Typography className="text-white/80">
                  Problems you reported on your orders, and where they stand.
                </Typography>
              </div>
            </div>
          </motion.div>

          <PillSwitch
            value={group}
            onChange={(g) => {
              setGroup(g);
              setPage(1);
            }}
            options={[
              { key: "open", label: "Open", count: openCount },
              { key: "decided", label: "Decided", count: decidedCount },
            ]}
          />
        </div>
      }
      content={
        <div className="w-full p-16 sm:p-24 pt-0">
          {isLoading && <FuseLoading />}

          {isError && (
            <div className="flex flex-col items-center gap-12 py-48">
              <Typography>We could not load your complaints just now.</Typography>
              <Button variant="outlined" onClick={() => refetch()}>Try again</Button>
            </div>
          )}

          {!isLoading && !isError && items.length === 0 && !none && (
            <Typography className="py-48 text-center">{group === "open" ? "None open." : "None decided yet."}</Typography>
          )}

          {!isLoading && !isError && none && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center gap-12 py-64 px-24 rounded-2xl bg-white"
              style={{ border: "1px dashed rgba(229, 231, 235, 1)" }}
            >
              <div
                className="w-64 h-64 rounded-full flex items-center justify-center mb-8"
                style={{ background: "linear-gradient(135deg, rgba(249,115,22,0.15) 0%, rgba(234,88,12,0.1) 100%)" }}
              >
                <ReportProblemRounded sx={{ fontSize: 32, color: "#ea580c" }} />
              </div>
              <Typography className="font-bold text-18">Nothing to report — good news!</Typography>
              <Typography color="text.secondary" className="text-center max-w-320">
                You have not reported a problem. If something is wrong with an order you received, open the order and
                press "Report a problem".
              </Typography>
              <Button
                component={NavLinkAdapter}
                to="/marketplace/user/orders"
                variant="contained"
                className="mt-8"
                sx={{
                  background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                  borderRadius: 3,
                  textTransform: "none",
                  fontWeight: 700,
                  px: 3,
                }}
              >
                Go to my orders
              </Button>
            </motion.div>
          )}

          {!isLoading && items.length > 0 && (
            <div className="flex flex-col gap-12">
              {items.map((dispute, index) => (
                <DisputeCard key={dispute.id} dispute={dispute} index={index} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-12 mt-24">
              <Button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Typography variant="caption">
                Page {page} of {totalPages}
              </Typography>
              <Button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </div>
      }
    />
  );
}

export default MyDisputesPage;
