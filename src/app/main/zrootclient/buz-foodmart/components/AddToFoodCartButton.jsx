import { useUpdateFoodCartItemQty } from "app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo";
import CartStepperView from "../../buz-marketplace/shops/components/CartStepperView";

/**
 * The food mart add-to-cart control (founder, 9 Dec 2026): the same button-that-becomes-a-stepper as the marketplace. A dish already in the cart shows
 * - count + (the minus becomes a bin at 1), never a second Add button. `stock` caps the + button for ready dishes only (cook-to-order dishes have no count);
 * the server enforces the same cap and answers with a plain reason.
 */
function AddToFoodCartButton({ onSubmit, loading, productId, cartItems, stock, disabled = false, disabledLabel }) {
  const { mutate: updateCartQty, isLoading: updating } = useUpdateFoodCartItemQty();
  const cartItem = (cartItems ?? []).find((element) => element?.martMenu?.id === productId);

  return (
    <CartStepperView
      cartItem={cartItem}
      onAdd={onSubmit}
      adding={loading}
      updating={updating}
      stock={stock}
      disabled={disabled}
      disabledLabel={disabledLabel}
      label="Add to cart"
      onUpdate={(flag, item) => updateCartQty({ flag, foodCartItemId: item.id })}
    />
  );
}

export default AddToFoodCartButton;
