import { memo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useUpdateCartItemQty } from "app/configs/data/server-calls/auth/userapp/a_marketplace/useProductsRepo";
import "./cart-stepper.css";

const CartIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="9" cy="20" r="1.4" />
    <circle cx="18" cy="20" r="1.4" />
    <path d="M2.5 3.5h2.7l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8a1.6 1.6 0 0 0 1.6-1.2L20.5 7H6.2" />
  </svg>
);

/**
 * The one add-to-cart control (founder, 7 Dec 2026): a button that becomes a - count + stepper once the item is in the cart, so a product is
 * never added twice. `cartItem` is the cart row for this product ({ id, quantity }) or undefined; `stock` caps the + button. At 1, - removes the item.
 */
function CartStepper({ cartItem, onAdd, adding = false, disabled = false, disabledLabel = "Not available", stock, label = "Add to cart", className = "" }) {
  const reduce = useReducedMotion();
  const { mutate: updateQty, isLoading: updating } = useUpdateCartItemQty();
  const qty = Number(cartItem?.quantity) || 0;
  const hasStock = Number.isFinite(Number(stock)) && stock !== null && stock !== undefined;
  const atMax = hasStock && qty >= Number(stock);

  if (disabled) {
    return (
      <button type="button" className={`cs-add cs-off ${className}`} disabled>
        {disabledLabel}
      </button>
    );
  }

  const spring = reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 26 };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {cartItem ? (
        <motion.div
          key="stepper"
          className={`cs-stepper ${updating ? "cs-busy" : ""} ${className}`}
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0, scale: 0.92 }}
          transition={spring}
          role="group"
          aria-label={`Quantity in your cart: ${qty}`}
        >
          <motion.button
            type="button"
            className="cs-step"
            whileTap={reduce ? undefined : { scale: 0.86 }}
            whileHover={reduce ? undefined : { scale: 1.08 }}
            onClick={() => updateQty({ flag: qty <= 1 ? "delete" : "decrease", cartItemId: cartItem.id })}
            disabled={updating}
            aria-label={qty <= 1 ? "Remove from cart" : "Decrease quantity"}
            title={qty <= 1 ? "Remove from cart" : "Decrease quantity"}
          >
            {qty <= 1 ? (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
              </svg>
            ) : (
              <span aria-hidden="true">−</span>
            )}
          </motion.button>
          <span className="cs-count" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={qty}
                initial={reduce ? false : { y: 10, opacity: 0, scale: 1.3 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={reduce ? undefined : { y: -10, opacity: 0 }}
                transition={spring}
              >
                {qty}
              </motion.span>
            </AnimatePresence>
            <small>in cart</small>
          </span>
          <motion.button
            type="button"
            className="cs-step"
            whileTap={reduce ? undefined : { scale: 0.86 }}
            whileHover={reduce ? undefined : { scale: 1.08 }}
            onClick={() => updateQty({ flag: "increase", cartItemId: cartItem.id })}
            disabled={updating || atMax}
            aria-label="Increase quantity"
            title={atMax ? `Only ${stock} in stock` : "Increase quantity"}
          >
            <span aria-hidden="true">+</span>
          </motion.button>
        </motion.div>
      ) : (
        <motion.button
          key="add"
          type="button"
          className={`cs-add ${adding ? "cs-loading" : ""} ${className}`}
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0, scale: 0.94 }}
          transition={spring}
          whileHover={reduce ? undefined : { y: -2 }}
          whileTap={reduce ? undefined : { scale: 0.96 }}
          onClick={onAdd}
          disabled={adding}
        >
          {adding ? <span className="cs-spin" aria-hidden="true" /> : <CartIcon />}
          <span>{adding ? "Adding…" : label}</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export default memo(CartStepper);
