import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const NAVY = '#0f2a4a';
const ORANGE = '#f97316';
const SKY = '#e0f2fe';
const LEAF = '#86efac';

/** The small drawing in the middle of each scene. Every one sits on the same ground and sun, so the scenes read as one set. */
const SCENES = {
	// a house with a question mark: the home or estate is missing
	missing: (
		<>
			<rect x="95" y="70" width="110" height="80" rx="6" fill="#fff" stroke={NAVY} strokeWidth="4" />
			<path d="M85 75 L150 25 L215 75 Z" fill={ORANGE} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
			<rect x="132" y="108" width="36" height="42" rx="4" fill={NAVY} />
			<text x="150" y="62" textAnchor="middle" fontSize="40" fontWeight="800" fill="#fff">?</text>
		</>
	),
	// a magnifier over a map pin: nothing matches
	search: (
		<>
			<path d="M120 40 a30 30 0 1 1 60 0 c0 24 -30 56 -30 56 s-30 -32 -30 -56z" fill={ORANGE} stroke={NAVY} strokeWidth="4" />
			<circle cx="150" cy="40" r="11" fill="#fff" />
			<circle cx="190" cy="112" r="26" fill="#fff" fillOpacity=".6" stroke={NAVY} strokeWidth="6" />
			<path d="M209 131 L236 158" stroke={NAVY} strokeWidth="9" strokeLinecap="round" />
		</>
	),
	// a calendar with a key: no viewings yet
	viewing: (
		<>
			<rect x="100" y="50" width="100" height="95" rx="10" fill="#fff" stroke={NAVY} strokeWidth="4" />
			<rect x="100" y="50" width="100" height="26" rx="10" fill={NAVY} />
			<circle cx="128" cy="44" r="5" fill={ORANGE} />
			<circle cx="172" cy="44" r="5" fill={ORANGE} />
			<circle cx="138" cy="108" r="12" fill="none" stroke={ORANGE} strokeWidth="6" />
			<path d="M150 108 H182 M170 108 v12 M180 108 v9" stroke={ORANGE} strokeWidth="6" strokeLinecap="round" />
		</>
	),
	// a price tag: no offers yet
	offer: (
		<>
			<path d="M110 60 H185 L215 100 L185 140 H110 a10 10 0 0 1 -10 -10 V70 a10 10 0 0 1 10 -10z" fill="#fff" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
			<circle cx="122" cy="100" r="7" fill={ORANGE} />
			<text x="165" y="110" textAnchor="middle" fontSize="30" fontWeight="800" fill={NAVY}>₦</text>
		</>
	),
	// a document with a tick: no purchases yet
	purchase: (
		<>
			<rect x="108" y="38" width="84" height="108" rx="8" fill="#fff" stroke={NAVY} strokeWidth="4" />
			<path d="M124 66 H176 M124 84 H176 M124 102 H156" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />
			<circle cx="184" cy="130" r="22" fill="#16a34a" stroke="#fff" strokeWidth="4" />
			<path d="M174 130 l8 8 l14 -16" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
		</>
	),
	// a heart on a house: nothing saved
	heart: (
		<>
			<rect x="110" y="84" width="80" height="62" rx="6" fill="#fff" stroke={NAVY} strokeWidth="4" />
			<path d="M102 88 L150 48 L198 88" fill="none" stroke={NAVY} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
			<path d="M150 134 c-26 -16 -26 -34 -11 -38 c8 -2 11 4 11 4 s3 -6 11 -4 c15 4 15 22 -11 38z" fill={ORANGE} />
		</>
	),
	// a bell: no alerts
	bell: (
		<>
			<path d="M150 42 c-26 0 -38 20 -38 44 v24 l-14 16 h104 l-14 -16 V86 c0 -24 -12 -44 -38 -44z" fill="#fff" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
			<circle cx="150" cy="148" r="10" fill={ORANGE} />
			<circle cx="190" cy="52" r="10" fill={ORANGE} />
		</>
	),
	// two speech bubbles: no conversations
	chat: (
		<>
			<path d="M92 56 h106 a12 12 0 0 1 12 12 v44 a12 12 0 0 1 -12 12 h-62 l-24 20 v-20 h-20 a12 12 0 0 1 -12 -12 V68 a12 12 0 0 1 12 -12z" fill="#fff" stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
			<path d="M222 96 h26 a10 10 0 0 1 10 10 v34 a10 10 0 0 1 -10 10 h-12 v16 l-20 -16 h-34 a10 10 0 0 1 -10 -10" fill={ORANGE} />
			<circle cx="116" cy="90" r="5" fill={NAVY} />
			<circle cx="145" cy="90" r="5" fill={NAVY} />
			<circle cx="174" cy="90" r="5" fill={NAVY} />
		</>
	)
};

/**
 * The page for "nothing here" and "not found": a small drawing, one honest sentence and the next step.
 * `variant` picks the drawing (missing, search, viewing, offer, purchase, heart, bell, chat). `to` or `onClick` gives the button; `compact` is for inside a card.
 */
export default function EmptyState({ variant = 'search', title, text, actionLabel, to, onClick, compact = false, testId }) {
	const size = compact ? 160 : 260;
	const button = { background: NAVY, color: '#fff', textDecoration: 'none' };
	return (
		<div className={`flex flex-col items-center text-center ${compact ? 'py-16' : 'p-32'}`} data-testid={testId || 'empty-state'}>
			<motion.svg
				width={size}
				viewBox="0 0 300 180"
				aria-hidden="true"
				initial={{ opacity: 0, scale: 0.85 }}
				animate={{ opacity: 1, scale: 1 }}
				transition={{ duration: 0.4 }}
			>
				<circle cx="150" cy="95" r="78" fill={SKY} />
				<circle cx="238" cy="30" r="14" fill="#fde68a" />
				<ellipse cx="150" cy="156" rx="118" ry="16" fill={LEAF} />
				<motion.g animate={{ y: [0, -6, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}>
					{SCENES[variant] || SCENES.search}
				</motion.g>
			</motion.svg>
			<div className={`${compact ? 'text-16' : 'text-22'} font-extrabold mt-8`} style={{ color: NAVY }}>{title}</div>
			{text && <p className="text-14 mt-4" style={{ color: '#64748b', maxWidth: 420 }}>{text}</p>}
			{actionLabel && to && (
				<Link to={to} className="rounded-full px-20 py-10 text-14 font-bold mt-16" style={button}>{actionLabel}</Link>
			)}
			{actionLabel && !to && onClick && (
				<button type="button" onClick={onClick} className="rounded-full px-20 py-10 text-14 font-bold mt-16" style={button}>{actionLabel}</button>
			)}
		</div>
	);
}
