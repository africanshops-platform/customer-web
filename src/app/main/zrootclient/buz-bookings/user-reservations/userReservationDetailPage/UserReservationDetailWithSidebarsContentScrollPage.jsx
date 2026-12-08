import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { differenceInCalendarDays } from 'date-fns';
import { formatCurrency } from 'src/app/main/vendors-shop/PosUtils';
import { formatStayDay } from 'src/app/utils/stayDates';
import { useCancelUserReservation, useGetUserSingleTrip } from 'app/configs/data/server-calls/auth/userapp/a_bookings/use-reservations';
import { IN_APP_CHAT_ENABLED } from 'src/app/shared-components/chat/chatAvailability';
import OrderShell, { Fact, OrderHero, OrderState, Panel } from '../../../shared-activity/OrderShell';
import StayCodesCard from '../StayCodesCard';
import PropertyChatDialog from './shared-components/PropertyChatDialog';
import StayMap from './shared-components/DemoSidebarRight';
import { stayMoney } from '../stayMoney';

/** One stay. */
function UserReservationDetailWithSidebarsContentScrollPage() {
  const { reservationId } = useParams();
  const { data, isLoading, isError } = useGetUserSingleTrip(reservationId);
  const reservation = data?.data?.reservation;
  const cancelMyReservation = useCancelUserReservation();
  const [chatOpen, setChatOpen] = useState(false);

  if (isLoading || isError || !reservation) {
    return (
      <OrderShell kind="stays" noun="stay" help={{ type: 'STAY', id: reservationId }}>
        <OrderState noun="stay" isLoading={isLoading} isError={isError} missing />
      </OrderShell>
    );
  }

  const money = stayMoney(reservation);
  const daysToGo = differenceInCalendarDays(new Date(reservation.startDate), new Date());

  const cancelReservation = () => {
    if (window.confirm(reservation.isPaid
        ? 'Are you certain about this? Your stay price will be refunded. The VAT and the Transaction fee are not refunded. This cannot be reversed unless you place a new reservation.'
        : 'Are you certain about this? Once cancelled, this action cannot be reversed unless a new reservation is placed.')) {
      cancelMyReservation.mutate({ reservationId: reservation._id || reservation.id, isPaid: !!reservation.isPaid });
    }
  };

  return (
    <OrderShell
      kind="stays"
      noun="stay"
      help={{ type: 'STAY', id: reservation.id }}
      aside={<div className="agd-map"><StayMap reservation={reservation} /></div>}
    >
      <OrderHero
        icon="🏨"
        title={reservation.bookingPropertyName || 'Your stay'}
        sub={[reservation.bookingPropertyAddress, `Placed ${formatStayDay(reservation.createdAt)}`].filter(Boolean).join(' · ')}
        state={reservation.isTripFullfiled ? 'Stay fulfilled' : 'Stay not fulfilled'}
        tone={reservation.isTripFullfiled ? 'green' : 'amber'}
        amountLabel="Total"
        amount={`₦${formatCurrency(money.total)}`}
        steps={[
          { label: 'Check-in', done: !!reservation.isCheckIn, note: reservation.isCheckIn ? 'Checked in' : formatStayDay(reservation.startDate) },
          { label: 'Check-out', done: !!reservation.isCheckOut, note: reservation.isCheckOut ? 'Checked out' : formatStayDay(reservation.endDate) }
        ]}
      />

      {/* The guest's check-in / check-out code on screen */}
      <StayCodesCard reservation={reservation} />

      <Panel icon="📅" title="Stay period">
        <Fact label="Check-in">{formatStayDay(reservation.startDate)}</Fact>
        <Fact label="Check-out">{formatStayDay(reservation.endDate)}</Fact>
        <Fact label="Booking ID">{reservation.id}</Fact>
      </Panel>

      <Panel icon="💳" title="Payment">
        <Fact label="Payment method">{reservation.paymentdatas?.paymentMethod || 'Not specified'}</Fact>
        <Fact label="Stay price">₦{formatCurrency(money.price)}</Fact>
        <Fact label="VAT (7.5%)">₦{formatCurrency(money.vat)}</Fact>
        {money.fee > 0 && <Fact label="Transaction fee">₦{formatCurrency(money.fee)}</Fact>}
        <Fact label="Total amount paid" strong>₦{formatCurrency(money.total)}</Fact>
      </Panel>

      {!reservation.isCheckIn && (
        <Panel icon="↩️" title="Change of plans?" tone="warm">
          {daysToGo > 2 ? (
            <div className="agd-acts">
              <button type="button" className="agd-btn danger" onClick={cancelReservation}>Cancel this reservation</button>
            </div>
          ) : (
            <p>Cancellation is not available: it closes 48 hours before check-in, so the host has time to re-let the room. You are expected to take this stay. If something serious has happened, contact support.</p>
          )}
          <p className="agd-note">Reservations are eligible for refund if cancelled more than 48 hours before check-in. The refund is the stay price; the VAT and the Transaction fee are not refunded.</p>
        </Panel>
      )}

      {IN_APP_CHAT_ENABLED && (
        <>
          <button type="button" className="agd-btn" onClick={() => setChatOpen(!chatOpen)}>Chat with us</button>
          <PropertyChatDialog open={chatOpen} onClose={() => setChatOpen(false)} reservation={reservation} />
        </>
      )}
    </OrderShell>
  );
}

export default UserReservationDetailWithSidebarsContentScrollPage;
