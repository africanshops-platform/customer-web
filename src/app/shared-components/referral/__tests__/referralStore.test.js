/* eslint-env jest */
import {
	parseReferralFromSearch,
	captureReferralFromSearch,
	getStoredReferral,
	clearStoredReferral,
	referralParams
} from '../referralStore';

describe('referral persistence', () => {
	beforeEach(() => window.localStorage.clear());

	test('reads each of the three params', () => {
		expect(parseReferralFromSearch('?usersref=ABC-1a2b-XYZ12')).toEqual({ type: 'user', code: 'ABC-1a2b-XYZ12' });
		expect(parseReferralFromSearch('?merchantref=MER-1a2b-XYZ12')).toEqual({ type: 'merchant', code: 'MER-1a2b-XYZ12' });
		expect(parseReferralFromSearch('?adminref=ADM-1a2b-XYZ12')).toEqual({ type: 'admin', code: 'ADM-1a2b-XYZ12' });
	});

	test('ignores empty, bad and missing codes', () => {
		expect(parseReferralFromSearch('')).toBeNull();
		expect(parseReferralFromSearch('?usersref=')).toBeNull();
		expect(parseReferralFromSearch('?usersref=<script>')).toBeNull();
		expect(parseReferralFromSearch('?x=1')).toBeNull();
	});

	test('a link on any page is kept and survives until sign-up', () => {
		captureReferralFromSearch('?merchantref=MER-1a2b-XYZ12');
		expect(getStoredReferral()).toEqual({ type: 'merchant', code: 'MER-1a2b-XYZ12' });
		expect(referralParams('')).toEqual({ merchantref: 'MER-1a2b-XYZ12' });
	});

	test('the last link wins', () => {
		captureReferralFromSearch('?usersref=FIR-1a2b-XYZ12');
		captureReferralFromSearch('?adminref=SEC-1a2b-XYZ12');
		expect(getStoredReferral()).toEqual({ type: 'admin', code: 'SEC-1a2b-XYZ12' });
	});

	test('a page without a code never wipes the saved one', () => {
		captureReferralFromSearch('?usersref=FIR-1a2b-XYZ12');
		captureReferralFromSearch('?tab=2');
		expect(getStoredReferral()).toEqual({ type: 'user', code: 'FIR-1a2b-XYZ12' });
	});

	test('the address beats the saved code, and clearing removes it', () => {
		captureReferralFromSearch('?usersref=OLD-1a2b-XYZ12');
		expect(referralParams('?usersref=NEW-1a2b-XYZ12')).toEqual({ usersref: 'NEW-1a2b-XYZ12' });
		clearStoredReferral();
		expect(getStoredReferral()).toBeNull();
		expect(referralParams('')).toBeUndefined();
	});

	test('a damaged saved value is ignored', () => {
		window.localStorage.setItem('as_referral_v1', '{oops');
		expect(getStoredReferral()).toBeNull();
	});
});
