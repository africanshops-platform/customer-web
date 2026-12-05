import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { formatCurrency } from 'src/app/main/vendors-shop/PosUtils';
import {
  useCancelMyFoodOrder,
  useGetAuthUserFoodOrdersAndItems,
  useGetMartMenu,
  useReissueFoodDeliveryCode
} from 'app/configs/data/server-calls/auth/userapp/a_foodmart/useFoodMartsRepo';
import { IN_APP_CHAT_ENABLED } from 'src/app/shared-components/chat/chatAvailability';
import RaiseDisputeDialog from 'src/app/main/zrootclient/buz-disputes/RaiseDisputeDialog';
import FoodOrderTracker from '../components/FoodOrderTracker';
import DeliveryPartnerCard from '../components/DeliveryPartnerCard';
import { DeliveryCodePanel } from '../../buz-marketplace/components/DeliveryCodeCard';
import OrderShell, { Fact, OrderHero, OrderState, Panel } from '../../shared-activity/OrderShell';
import FoodRouteMap from './shared-components/DemoSidebarRight';
import ChatWidget from './ChatWidget';
import { canCancelFood } from './canCancel';

const FOOD_STEPS = [
  { key: "ordered",    label: "Order Received" },
  { key: "preparing",  label: "Kitchen Preparing" },
  { key: "on_the_way", label: "On the Way" },
  { key: "delivered",  label: "Delivered" },
];

function resolveActiveStep(orderData) {
  if (!orderData?.isPaid) return -1;
  if (orderData?.isDelivered) return 3;
  if (orderData?.isShipped)   return 2;
  if (orderData?.isPacked)    return 1;
  return 0;
}

function stateOf(order) {
  const s = order.status?.toLowerCase();
  if (order.kitchenStage === 'DECLINED' || order.isCancelled) return ['Declined', 'grey'];
  if (order.isCancelled) return ['Cancelled', 'grey'];
  if (order.kitchenStage === 'AWAITING_ACCEPTANCE') return ['Awaiting chef', 'amber'];
  if (order.kitchenStage === 'GONE_TO_MARKET') return ['At the market', 'blue'];
  if (order.kitchenStage === 'IN_PREPARATION') return ['Cooking', 'amber'];
  if (s === 'cancelled' || s === 'refunded') return ['Cancelled', 'grey'];
  if (order.isDelivered || s === 'delivered' || s === 'completed') return ['Delivered', 'green'];
  if (order.isShipped) return ['On the way', 'blue'];
  if (order.isPacked) return ['Packed', 'amber'];
  return order.isPaid ? ['Confirmed', 'amber'] : ['Unpaid', 'grey'];
}

/** One food order. */
function FoodmartOrderDetailWithSidebarsContentScrollPage() {
  const { foodOrderId } = useParams();
  const { data, isLoading, isError } = useGetAuthUserFoodOrdersAndItems(foodOrderId);
  const order = data?.data?.rcs_order;
  // The order only carries the restaurant's id, so its name is looked up (cached).
  const { data: martRes } = useGetMartMenu(typeof order?.foodMart === 'string' ? order.foodMart : '');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const cancelOrder = useCancelMyFoodOrder();

  if (isLoading || isError || !order) {
    return (
      <OrderShell kind="food" noun="food order" help={{ type: 'FOOD', id: foodOrderId }}>
        <OrderState noun="food order" isLoading={isLoading} isError={isError} missing />
      </OrderShell>
    );
  }

  const [state, tone] = stateOf(order);
  const activeStep = resolveActiveStep(order);
  const restaurantName = order.foodMart?.title || martRes?.data?.foodMart?.title || order.rcsVendor?.title || 'Restaurant';
  const reference = order.paymentResult?.reference || order.id?.slice(0, 12);
  const total = order.grandTotal ?? order.totalPrice ?? 0;
  const cancelled = order.isCancelled || ['cancelled', 'refunded'].includes(order.status?.toLowerCase());
  const items = order.foodOrderItems || [];

  return (
    <OrderShell
      kind="food"
      noun="food order"
      help={{ type: 'FOOD', id: order.id || foodOrderId, items: items.map((i) => ({ id: i.id, name: i.name })) }}
      aside={<div className="agd-map"><FoodRouteMap orderData={order} /></div>}
    >
      <OrderHero
        icon="🍲"
        title={restaurantName}
        sub={[order.createdAt && `Placed ${new Date(order.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}`, reference && `Ref #${reference}`].filter(Boolean).join(' · ')}
        state={state}
        tone={tone}
        amountLabel="Total"
        amount={`₦${formatCurrency(total)}`}
        steps={order.isPaid && !order.kitchenStage && !cancelled ? FOOD_STEPS.map((s, i) => ({ label: s.label, done: i <= activeStep })) : null}
      />

      {/* Delivery code: only for paid delivery orders; a lost code is replaced, never re-shown */}
      {order.isPaid && !cancelled && (order.orderType ?? 'DELIVERY') === 'DELIVERY' && !order.isWalkIn && (
        <DeliveryCodePanel order={order} orderId={order.id || foodOrderId} useReissue={useReissueFoodDeliveryCode} who="the restaurant's rider" />
      )}

      <DeliveryPartnerCard order={order} />

      {order.isPaid && !cancelled && order.kitchenStage && <FoodOrderTracker order={order} />}

      {items.map((item) => (
        <Panel key={item._id || item.id}>
          <div className="agd-item">
            <div className="agd-pic" style={item.image ? { backgroundImage: `url("${item.image}")` } : undefined}>{item.image ? '' : '🍲'}</div>
            <div className="what">
              <h4>{item.name}</h4>
              <small>{item.quantity} × ₦{formatCurrency(item.price)}</small>
              {/* An item travels with its order: the item has no delivery state of its own. */}
              {item.isCanceled ? (
                <span className="agh-pill grey">Cancelled</span>
              ) : (
                <span className={`agh-pill ${tone}`}>{tone === 'green' ? '✓ Delivered' : state}</span>
              )}
            </div>
            <strong>₦{formatCurrency(item.price * item.quantity)}</strong>
          </div>
        </Panel>
      ))}

      {canCancelFood(order) && (
        <Panel icon="↩️" title="Change of plans?" tone="warm">
          {asking ? (
            <>
              <p>
                Cancel this order? Your order amount of <b>₦{formatCurrency(total)}</b> is refunded. The transaction fee is not refunded.
              </p>
              <div className="agd-acts">
                <button type="button" className="agd-btn" onClick={() => setAsking(false)}>Keep my order</button>
                <button
                  type="button"
                  className="agd-btn danger"
                  disabled={cancelOrder.isLoading}
                  onClick={() => cancelOrder.mutate(order.id || foodOrderId, { onSettled: () => setAsking(false) })}
                >
                  {cancelOrder.isLoading ? 'Cancelling…' : 'Yes, cancel order'}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>You can cancel until your food is sent out, or, for food made for you, until the kitchen starts on it.</p>
              <div className="agd-acts">
                <button type="button" className="agd-btn danger" onClick={() => setAsking(true)}>Cancel order</button>
              </div>
            </>
          )}
        </Panel>
      )}

      {/* Order-level flag, which is what the backend checks for a problem report. */}
      {order.isDelivered && (
        <Panel icon="⚠️" title="Problem with what arrived?" tone="warm">
          <div className="agd-acts">
            <button type="button" className="agd-btn danger" onClick={() => setDisputeOpen(true)}>Report an issue</button>
          </div>
        </Panel>
      )}

      <Panel icon="💳" title="Payment">
        <Fact label="Payment method">{order.paymentResult?.paymentMethod}</Fact>
        <Fact label="Payment">{order.isPaid ? '✓ Paid' : 'Pending'}</Fact>
        <Fact label="Total" strong>₦{formatCurrency(total)}</Fact>
      </Panel>

      <RaiseDisputeDialog open={disputeOpen} onClose={() => setDisputeOpen(false)} orderId={foodOrderId} orderType="FOOD" />
      {IN_APP_CHAT_ENABLED && <ChatWidget restaurantName={restaurantName} orderRef={reference} />}
    </OrderShell>
  );
}

export default FoodmartOrderDetailWithSidebarsContentScrollPage;
