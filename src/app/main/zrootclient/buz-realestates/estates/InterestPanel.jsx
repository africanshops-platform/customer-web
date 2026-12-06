import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setSessionRedirectUrl } from '@fuse/core/FuseAuthorization/sessionRedirectUrl';
import { selectUser, selectIsUserGuest } from 'src/app/auth/user/store/userSlice';
import { useMyEstateInterests, useRegisterEstateInterest } from 'app/configs/data/server-calls/auth/userapp/a_estates/useEstatesRepo';

const field = { width: '100%', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 12px', fontSize: 14, background: '#fff', marginTop: 8 };

/**
 * launch-75: "Register your interest" box of customer-estates-v2 screen 5. Interest only: no payment, and the buyer
 * must tick that the company may contact them. Guests are sent to sign in and come back to this estate.
 */
export default function InterestPanel({ estate }) {
	const navigate = useNavigate();
	const user = useSelector(selectUser);
	const guest = useSelector(selectIsUserGuest);
	const mine = useMyEstateInterests(!guest);
	const register = useRegisterEstateInterest(estate.slug);
	const [unitTypeId, setUnitTypeId] = useState('');
	const [phone, setPhone] = useState('');
	const [consent, setConsent] = useState(false);
	const [error, setError] = useState('');
	const already = (mine.data?.data?.interests || []).some((i) => i.estate?.slug === estate.slug);
	const done = already || register.isSuccess;

	/** What stops the registration, or '' when it can go ahead. */
	const problem = () => {
		if (!consent) return 'Tick the box so the company may contact you.';
		if (!phone && !user?.email) return 'Add a phone number so the company can reach you.';
		return '';
	};

	const submit = () => {
		setError('');
		if (guest) {
			setSessionRedirectUrl(`/realestate/estates/${estate.slug}`);
			navigate('/sign-in');
			return;
		}
		const blocked = problem();
		if (blocked) {
			setError(blocked);
			return;
		}
		register.mutate(
			{ name: user?.name || 'Interested buyer', phone: phone || undefined, email: user?.email || undefined, unitTypeId: unitTypeId || undefined, consent: true },
			{ onError: (e) => setError(e?.response?.data?.message || 'Could not register your interest. Try again.') }
		);
	};

	let buttonLabel = 'I am interested';
	if (guest) buttonLabel = 'Sign in to register interest';
	else if (register.isLoading) buttonLabel = 'Sending...';

	return (
		<div className="mt-12 rounded-xl bg-white p-14 shadow-md" data-testid="estate-interest" style={{ flex: 'none' }}>
			<div className="font-bold text-16">🚀 Register your interest</div>
			{done ? (
				<div className="text-14 mt-8" data-testid="estate-interest-done" style={{ color: '#15803d' }}>
					✔ Done. The developer will contact you. Nothing was charged.
				</div>
			) : (
				<>
					<div className="text-12" style={{ color: '#64748b' }}>
						The developer contacts you. No payment now.
					</div>
					<select aria-label="Which home type" value={unitTypeId} onChange={(e) => setUnitTypeId(e.target.value)} style={field}>
						<option value="">Which home type?</option>
						{(estate.unitTypes || []).map((u) => (
							<option key={u.id} value={u.id}>
								{u.name}
							</option>
						))}
					</select>
					{!guest && <input aria-label="Phone" placeholder="Your phone number" value={phone} onChange={(e) => setPhone(e.target.value)} style={field} />}
					<div className="flex items-start gap-8 text-13 mt-10" style={{ color: '#334155' }}>
						<input id="estate-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
						<label htmlFor="estate-consent">Share my phone and email with {estate.shopName || 'the developer'}</label>
					</div>
					{error && (
						<div className="text-13 mt-8" role="alert" style={{ color: '#b91c1c' }}>
							{error}
						</div>
					)}
					<button
						type="button"
						onClick={submit}
						disabled={register.isLoading}
						className="w-full mt-12 py-10 rounded-full text-15 font-bold text-white"
						style={{ background: 'linear-gradient(135deg,#fb923c,#ea580c)', opacity: register.isLoading ? 0.7 : 1 }}
					>
						{buttonLabel}
					</button>
				</>
			)}
		</div>
	);
}
