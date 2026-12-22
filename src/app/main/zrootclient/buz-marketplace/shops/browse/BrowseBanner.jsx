import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { useMutation, useQueryClient } from "react-query";
import { toast } from "app/shared-components/toast";
import { clearCommodityCartApi } from "app/configs/data/client/RepositoryAuthClient";

/** Says the list is limited to the cart's area, with the way out (reg-358). `browse` is what useBrowseArea returns. */
function BrowseBanner({ browse }) {
  const { area, name, showAll, showAllMarkets, backToArea } = browse;
  const [confirm, setConfirm] = useState(false);
  const queryClient = useQueryClient();
  const clear = useMutation(clearCommodityCartApi, {
    onSuccess: () => {
      setConfirm(false);
      queryClient.invalidateQueries(["__cart"]);
    },
    onError: () => toast.error("Your cart could not be cleared. Please try again."),
  });

  if (!area) return null;

  if (showAll) {
    return (
      <div className="mx-4 my-3 text-sm text-gray-700">
        Your cart is from {name}. Items from elsewhere can be viewed, not added.{" "}
        <Button size="small" onClick={backToArea}>
          Back to {name}
        </Button>
      </div>
    );
  }

  return (
    <div role="status" className="mx-4 my-3 rounded-xl border border-green-700 bg-green-50 p-4">
      <Typography className="font-bold">Showing {name} only</Typography>
      <Typography variant="body2">
        Your cart has items from there, so we show what you can add to it.
      </Typography>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="small" variant="outlined" color="success" onClick={showAllMarkets}>
          Show all markets
        </Button>
        <Button size="small" variant="outlined" color="success" onClick={() => setConfirm(true)}>
          Clear cart
        </Button>
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Clear your cart?</DialogTitle>
        <DialogContent>Every item in it will be removed.</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Keep my cart</Button>
          <Button color="error" disabled={clear.isLoading} onClick={() => clear.mutate()}>
            Clear cart
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default BrowseBanner;
