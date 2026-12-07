import CartStepper from "./CartStepper";

/** The product page's add-to-cart control: the shared CartStepper, fed from the cart rows this page already has. */
const AddToProductCartButton = ({ onSubmit, loading, productId, cartItems, quantityLeft }) => {
  const cartItem = cartItems?.find((element) => element?.productId === productId);

  return (
    <CartStepper
      cartItem={cartItem}
      onAdd={onSubmit}
      adding={Boolean(loading)}
      stock={quantityLeft}
    />
  );
};

export default AddToProductCartButton;
