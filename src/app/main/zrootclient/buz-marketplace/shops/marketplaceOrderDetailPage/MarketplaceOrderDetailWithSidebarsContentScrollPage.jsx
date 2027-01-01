import { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import { useParams } from 'react-router-dom';
import { formatCurrency } from 'src/app/main/vendors-shop/PosUtils';
import { useGetAuthUserOrderItems } from 'app/configs/data/server-calls/auth/userapp/a_marketplace/useProductsRepo';
import { useCancleOrderItem, useRequestRefundOnOrderItem } from 'app/configs/data/server-calls/auth/userapp/a_marketplace/useProductsRepo';
import OrderRouteMap from './OrderRouteMap';
import OrderBorderTracking from './OrderBorderTracking';
import ReportGoodsDialog from 'src/app/main/zrootclient/buz-disputes/ReportGoodsDialog';
import { useDeliveryProof } from 'app/configs/data/server-calls/auth/userapp/a_marketplace/useDeliveryProof';
import { CheckYourItems, PhotosAtDelivery } from './DeliveryPhotos';
import ReportProblem from './ReportProblem';
import { paymentSummary } from 'src/app/main/zrootclient/shared/paymentSummary';
import { DeliveryCodePanel } from '../../components/DeliveryCodeCard';
import OrderShell, { Fact, OrderHero, OrderState, Panel } from '../../../shared-activity/OrderShell';
import { canCancelItem, canTakeRefund, droppedLabel, isWarehouseRouted, warehouseStatusLabel, warehouseTimeline } from './shared-components/orderTracking';

/** One goods order. */
function MarketplaceOrderDetailWithSidebarsContentScrollPage() {
  const { orderId } = useParams();
  const { data: orderData, isLoading, isError } = useGetAuthUserOrderItems(orderId);
  const userOrder = orderData?.data?.order;
  // What the card was actually charged (order total + the transaction fee the customer paid), null when the payment record has no usable amount.
  const paid = paymentSummary(userOrder?.totalPrice, userOrder?.paymentResult);
  const cancelOrderItem = useCancleOrderItem();
  const requestRefund = useRequestRefundOnOrderItem();

  // reg-431: photos of the items, taken at hand-over.
  const proof = useDeliveryProof(orderId, { enabled: Boolean(userOrder) && !userOrder.isCancelled, live: !userOrder?.isDelivered });

  // Dialog states
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [disputeDialogOpen, setDisputeDialogOpen] = useState(false);

  const handleCancelDialogOpen = (itemId) => {
    setSelectedItemId(itemId);
    setCancelDialogOpen(true);
  };

  const handleCancelDialogClose = () => {
    setCancelDialogOpen(false);
    setSelectedItemId(null);
  };

  const handleRefundDialogOpen = (itemId) => {
    setSelectedItemId(itemId);
    setRefundDialogOpen(true);
  };

  const handleRefundDialogClose = () => {
    setRefundDialogOpen(false);
    setSelectedItemId(null);
  };

  const confirmCancellation = () => {
    if (selectedItemId) {
      cancelOrderItem.mutate(selectedItemId);
      handleCancelDialogClose();
    }
  };

  const confirmRefundRequest = () => {
    if (selectedItemId) {
      requestRefund.mutate(selectedItemId);
      handleRefundDialogClose();
    }
  };

  if (isLoading || isError || !userOrder) {
    return (
      <OrderShell kind="goods" noun="order" help={{ type: 'GOODS', id: orderId }}>
        <OrderState noun="order" isLoading={isLoading} isError={isError} missing />
      </OrderShell>
    );
  }

  const routed = isWarehouseRouted(userOrder);
  const state = userOrder.isDelivered
    ? 'Delivered'
    : routed
      ? warehouseStatusLabel(userOrder)
      : userOrder.hasArrivedWarehouse
        ? 'At warehouse'
        : userOrder.isShipped
          ? 'Shipped'
          : userOrder.isPacked
            ? 'Packaged'
            : 'Processing';
  const steps = routed
    ? warehouseTimeline(userOrder).map((s) => ({
        label: s.label || s.title || s.key,
        done: s.state === 'done',
        note: s.state === 'done' ? s.doneText : s.state === 'active' ? s.activeText || 'Pending…' : 'Pending…'
      }))
    : [
        { label: 'Packaged', done: !!userOrder.isPacked },
        { label: 'Shipped', done: !!userOrder.isShipped },
        { label: 'Arrived', done: !!userOrder.hasArrivedWarehouse },
        { label: 'Delivered', done: !!userOrder.isDelivered }
      ];
  const reference = userOrder.paymentResult?.reference;
  const items = userOrder.orderItems || [];
  const report = <ReportProblem order={userOrder} onReport={() => setDisputeDialogOpen(true)} />;

  return (
    <OrderShell kind="goods" noun="order" report={report} help={{ type: 'GOODS', id: orderId, items: items.map((i) => ({ id: i.id, name: i.name })) }}>
      <OrderHero
        icon="🛍️"
        title={`Order #${String(userOrder.id || userOrder._id || '').slice(-8).toUpperCase() || 'N/A'}`}
        sub={[`Placed ${new Date(userOrder.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}`, reference && `Ref ${reference}`].filter(Boolean).join(' · ')}
        state={state}
        tone={userOrder.isDelivered ? 'green' : 'amber'}
        amountLabel="Order total"
        amount={`₦${formatCurrency(userOrder.totalPrice)}`}
        steps={steps}
      />

      {!userOrder.isDelivered && proof.data?.photos.length > 0 && <CheckYourItems orderId={orderId} proof={proof.data} />}
      {userOrder.isDelivered && <PhotosAtDelivery orderId={orderId} proof={proof.data} failed={proof.isError} onRetry={() => proof.refetch()} />}

      {/* Delivery code: shown once at checkout; here the customer can only ask for a NEW one */}
      <DeliveryCodePanel order={userOrder} orderId={orderId} />

      {/* reg-350: where a cross-border order is, post by post (nothing for a domestic order) */}
      <OrderBorderTracking order={userOrder} />

      {items.map((orderItem) => (
        <Panel key={orderItem.id}>
          <div className="agd-item">
            <div className="agd-pic" style={orderItem.image ? { backgroundImage: `url("${orderItem.image}")` } : undefined}>{orderItem.image ? '' : '🛍️'}</div>
            <div className="what">
              <h4>{orderItem.name}</h4>
              <small>{orderItem.quantity} × ₦{formatCurrency(orderItem.price)}</small>
              {!orderItem.isCanceled && (
                <span className={`agh-pill ${orderItem.isDelivered || userOrder.isDelivered ? 'green' : 'amber'}`}>
                  {orderItem.isDelivered || userOrder.isDelivered ? '✓ Delivered' : routed ? warehouseStatusLabel(userOrder) : state}
                </span>
              )}
              {orderItem.isCanceled && <span className="agh-pill grey">{droppedLabel(orderItem)}</span>}
              {orderItem.isRefundRequested && <span className="agh-pill blue">Refund pending</span>}
            </div>
            <strong>₦{formatCurrency(orderItem.price * orderItem.quantity)}</strong>
          </div>
          <div className="agd-acts">
            {canCancelItem(userOrder, orderItem) && (
              <button type="button" className="agd-btn danger" onClick={() => handleCancelDialogOpen(orderItem.id)}>Cancel item</button>
            )}
            {canTakeRefund(orderItem) && (
              <button type="button" className="agd-btn" onClick={() => handleRefundDialogOpen(orderItem.id)}>{orderItem.supplyState === 'OPEN_GAP' ? 'Refund me instead' : 'Request refund'}</button>
            )}
          </div>
        </Panel>
      ))}

      {/* On wide screens this sits in the right section; there the right section is always in reach. */}
      <div className="agd-narrow">{report}</div>

      <Panel icon="💳" title="Payment">
        <Fact label="Payment method">{userOrder.paymentResult?.paymentMethod}</Fact>
        {/* What the card was actually charged: the order total plus the transaction fee the customer paid on top (null when unknown). */}
        {paid && paid.gatewayFeeNaira > 0 ? (
          <>
            <Fact label="Order total">₦{formatCurrency(userOrder.totalPrice)}</Fact>
            <Fact label="Transaction fee" testId="order-gateway-fee">₦{formatCurrency(paid.gatewayFeeNaira)}</Fact>
            <Fact label="Total paid" strong testId="order-total-paid">₦{formatCurrency(paid.chargedNaira)}</Fact>
          </>
        ) : (
          <Fact label="Total amount" strong>₦{formatCurrency(userOrder.totalPrice)}</Fact>
        )}
      </Panel>

      <OrderRouteMap order={userOrder} />

      {disputeDialogOpen && (
        <ReportGoodsDialog
          orderId={orderId}
          items={items.filter((i) => !i.isCanceled).map((i) => ({ id: i.id, name: i.name }))}
          deliveryPhotos={proof.data?.photos}
          onClose={() => setDisputeDialogOpen(false)}
        />
      )}

        {/* Cancel Confirmation Dialog */}
        <Dialog
          open={cancelDialogOpen}
          onClose={handleCancelDialogClose}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: "16px",
              overflow: "hidden",
            },
          }}
        >
          <DialogTitle
            sx={{
              background: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
              color: "white",
              padding: "24px",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span className="font-bold text-xl">Cancel Order Item?</span>
          </DialogTitle>

          <DialogContent sx={{ padding: "32px 24px" }}>
            <Typography variant="h6" className="font-bold text-gray-800 mb-3">
              Are you sure you want to cancel this item?
            </Typography>
            <Typography variant="body1" className="text-gray-700 leading-relaxed mb-4">
              Once cancelled, this item will no longer be processed. This action cannot be undone.
            </Typography>
            <div
              className="p-4 rounded-xl"
              style={{
                background:
                  "linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.05) 100%)",
                border: "2px solid rgba(239, 68, 68, 0.2)",
              }}
            >
              <Typography variant="body2" className="text-gray-700">
                <strong>Note:</strong> You can request a refund after cancellation if payment was
                made.
              </Typography>
            </div>
          </DialogContent>

          <DialogActions sx={{ padding: "16px 24px 24px", gap: 2 }}>
            <Button
              onClick={handleCancelDialogClose}
              variant="outlined"
              fullWidth
              sx={{
                borderColor: "#9ca3af",
                color: "#6b7280",
                "&:hover": {
                  borderColor: "#6b7280",
                  backgroundColor: "#f3f4f6",
                },
                textTransform: "none",
                fontWeight: 600,
                padding: "10px 24px",
              }}
            >
              Keep Item
            </Button>
            <Button
              onClick={confirmCancellation}
              variant="contained"
              fullWidth
              disabled={cancelOrderItem.isLoading}
              sx={{
                background: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
                color: "white",
                "&:hover": {
                  background: "linear-gradient(135deg, #b91c1c 0%, #991b1b 100%)",
                  boxShadow: "0 8px 20px rgba(220, 38, 38, 0.4)",
                },
                textTransform: "none",
                fontWeight: "bold",
                padding: "10px 24px",
              }}
            >
              {cancelOrderItem.isLoading ? "Cancelling..." : "Yes, Cancel Item"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Refund Request Dialog */}
        <Dialog
          open={refundDialogOpen}
          onClose={handleRefundDialogClose}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: "16px",
              overflow: "hidden",
            },
          }}
        >
          <DialogTitle
            sx={{
              background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              color: "white",
              padding: "24px",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="font-bold text-xl">Request Refund</span>
          </DialogTitle>

          <DialogContent sx={{ padding: "32px 24px" }}>
            <Typography variant="h6" className="font-bold text-gray-800 mb-3">
              Request a refund for this item?
            </Typography>
            <Typography variant="body1" className="text-gray-700 leading-relaxed mb-4">
              Your refund request will be reviewed by our team. Once approved, the funds will be
              repatriated to your wallet.
            </Typography>
            <div
              className="p-4 rounded-xl"
              style={{
                background:
                  "linear-gradient(135deg, rgba(249, 115, 22, 0.1) 0%, rgba(234, 88, 12, 0.05) 100%)",
                border: "2px solid rgba(249, 115, 22, 0.2)",
              }}
            >
              <Typography variant="body2" className="text-gray-700">
                <strong>Note:</strong> Refunds typically take 3-5 business days to process after
                approval.
              </Typography>
            </div>
          </DialogContent>

          <DialogActions sx={{ padding: "16px 24px 24px", gap: 2 }}>
            <Button
              onClick={handleRefundDialogClose}
              variant="outlined"
              fullWidth
              sx={{
                borderColor: "#9ca3af",
                color: "#6b7280",
                "&:hover": {
                  borderColor: "#6b7280",
                  backgroundColor: "#f3f4f6",
                },
                textTransform: "none",
                fontWeight: 600,
                padding: "10px 24px",
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmRefundRequest}
              variant="contained"
              fullWidth
              disabled={requestRefund.isLoading}
              sx={{
                background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                color: "white",
                "&:hover": {
                  background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                  boxShadow: "0 8px 20px rgba(234, 88, 12, 0.4)",
                },
                textTransform: "none",
                fontWeight: "bold",
                padding: "10px 24px",
              }}
            >
              {requestRefund.isLoading ? "Submitting..." : "Submit Refund Request"}
            </Button>
          </DialogActions>
        </Dialog>
    </OrderShell>
  );
}

export default MarketplaceOrderDetailWithSidebarsContentScrollPage;
