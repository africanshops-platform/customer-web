import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { selectIsUserGuest } from 'src/app/auth/user/store/userSlice';
import { useMyFavorites, useToggleFavorite } from 'app/configs/data/server-calls/auth/userapp/a_estates/useShortlistRepo';

/** The heart on a home: saves it to "Saved homes" or takes it out again. A guest is sent to sign in. */
export default function SaveHeart({ propertyId, size = 36 }) {
	const guest = useSelector(selectIsUserGuest);
	const navigate = useNavigate();
	const saved = (useMyFavorites(!guest).data?.data?.payload || []).some((f) => f.propertyId === propertyId);
	const toggle = useToggleFavorite();

	return (
		<button
			type="button"
			aria-label={saved ? 'Remove from saved homes' : 'Save this home'}
			aria-pressed={saved}
			data-testid="save-heart"
			disabled={toggle.isLoading}
			onClick={(e) => {
				e.preventDefault();
				e.stopPropagation();
				if (guest) navigate('/sign-in');
				else toggle.mutate({ propertyId, saved });
			}}
			style={{ width: size, height: size, borderRadius: '50%', background: '#fff', boxShadow: '0 2px 8px #0003', fontSize: size * 0.5, lineHeight: 1, opacity: toggle.isLoading ? 0.6 : 1 }}
		>
			{saved ? '❤️' : '🤍'}
		</button>
	);
}
