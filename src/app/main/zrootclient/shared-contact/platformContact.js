/**
 * Platform contact line + off-platform trade warning (tracker customer-20).
 *
 * Buyers never see a shop's or venue's own phone number: showing it lets a trade move off the platform. "Call Seller"
 * dials the AfricanShops order line, and a warning sits beside it. One constant per app instead of copies per page.
 */
export const PLATFORM_ORDER_PHONE = "07087200297";

/** `tel:` href for the platform order line. */
export const PLATFORM_ORDER_TEL = `tel:${PLATFORM_ORDER_PHONE}`;

export const PLATFORM_TRADE_WARNING =
	"AfricanShops will not be held liable for any trade that does not go through the platform.";

/**
 * Ordering by phone is switched off until it is decided (founder, 29 Nov 2026): the shop page and status "Call to order"
 * buttons and the "call to place your order" lines. "Call Seller" and the other contact buttons stay. Set to true to switch it back on.
 */
export const PHONE_ORDERING_ENABLED = false;
