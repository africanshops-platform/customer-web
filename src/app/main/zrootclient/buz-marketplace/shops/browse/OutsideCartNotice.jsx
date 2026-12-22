import { Button, Typography } from "@mui/material";
import { Link } from "react-router-dom";

/** In place of Add to cart for a product the cart cannot take (reg-358). */
function OutsideCartNotice({ level, name }) {
  const place = { lga: "LGA" }[level] || level;
  return (
    <div data-testid="outside-cart">
      <Typography variant="body2" className="mb-2 text-gray-700">
        This item is sold in another {place}. Finish or clear your cart first.
      </Typography>
      <Button variant="contained" fullWidth disabled>
        Add to Cart
      </Button>
      <Link to="/marketplace/shop" className="mt-2 inline-block text-sm font-semibold">
        See items in {name}
      </Link>
    </div>
  );
}

export default OutsideCartNotice;
