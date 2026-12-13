import { memo } from "react";
import { useUpdateCartItemQty } from "app/configs/data/server-calls/auth/userapp/a_marketplace/useProductsRepo";
import CartStepperView from "./CartStepperView";

/** The marketplace add-to-cart control: the shared stepper look wired to the marketplace cart. */
function CartStepper(props) {
  const { mutate: updateQty, isLoading: updating } = useUpdateCartItemQty();

  return <CartStepperView {...props} updating={updating} onUpdate={(flag, cartItem) => updateQty({ flag, cartItemId: cartItem.id })} />;
}

export default memo(CartStepper);
