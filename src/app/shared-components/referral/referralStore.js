/**
 * Referral persistence (reg-220, founder 13 Dec 2026).
 *
 * A referral link can land on ANY page (home, a plan page, a store page), not only the sign-up page, so the code is
 * read from the address the moment the app starts, saved, and sent when the person registers. Rules:
 *  - the LAST link wins: a newer link replaces an older one;
 *  - it never expires;
 *  - a code the person types into the sign-up field beats the saved one (the form is prefilled from here and stays editable);
 *  - it is cleared only after the account is activated, never when a step fails;
 *  - an unknown code is harmless: the server ignores it and registration goes on.
 */
const KEY = 'as_referral_v1';
const PARAM_TO_TYPE = { adminref: 'admin', merchantref: 'merchant', usersref: 'user' };
const TYPE_TO_PARAM = { admin: 'adminref', merchant: 'merchantref', user: 'usersref' };
const CODE_RE = /^[A-Za-z0-9_-]{3,64}$/;

function store() {
	try {
		return typeof window !== 'undefined' ? window.localStorage : null;
	} catch (e) {
		return null;
	}
}

/** Pulls { type, code } out of a query string, or null. The first of adminref, merchantref, usersref that holds a valid code. */
export function parseReferralFromSearch(search) {
	if (!search) return null;
	let params;
	try {
		params = new URLSearchParams(search);
	} catch (e) {
		return null;
	}
	const param = Object.keys(PARAM_TO_TYPE).find((k) => CODE_RE.test((params.get(k) || '').trim()));
	if (param) return { type: PARAM_TO_TYPE[param], code: params.get(param).trim() };
	return null;
}

/** Saves the code found in the address, replacing any earlier one (last link wins). Returns what was saved, or null. */
export function captureReferralFromSearch(search) {
	const found = parseReferralFromSearch(search);
	const s = store();
	if (!found || !s) return found;
	try {
		s.setItem(KEY, JSON.stringify({ ...found, at: Date.now() }));
	} catch (e) {
		/* storage full or blocked: the code still rides on this page's own address */
	}
	return found;
}

export function getStoredReferral() {
	const s = store();
	if (!s) return null;
	try {
		const v = JSON.parse(s.getItem(KEY));
		return v && CODE_RE.test(v.code || '') && TYPE_TO_PARAM[v.type] ? { type: v.type, code: v.code } : null;
	} catch (e) {
		return null;
	}
}

export function clearStoredReferral() {
	const s = store();
	try {
		s?.removeItem(KEY);
	} catch (e) {
		/* nothing to clear */
	}
}

/** The query params the sign-up call takes: { usersref: 'CODE' } and so on. An address code (the latest link) beats the saved one. */
export function referralParams(search) {
	const r = parseReferralFromSearch(search) || getStoredReferral();
	return r ? { [TYPE_TO_PARAM[r.type]]: r.code } : undefined;
}
