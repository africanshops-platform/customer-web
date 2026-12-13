// reg-204: a delivery address is a house or plot number, a street and a city or area (and an optional landmark), so a rider can find the door.
// Everywhere downstream still receives ONE line, "12, Demo Street, Garki, Abuja. Landmark: opposite the filling station": the fields are joined into it
// and read back out of it (a saved address, a map pick or an older one-line address all open correctly in the fields).

const LANDMARK_MARK = /\.?\s*Landmark:\s*/i;
const HOUSE_WORD = /^(no\.?|plot|block|flat|house|suite|shop|room|km)\b/i;
const letters = (s) => (String(s ?? '').match(/\p{L}/gu) ?? []).length;

/** The fields from a one-line address. Never throws; missing parts come back as ''. */
export function parseAddress(line) {
	const [main, ...rest] = String(line ?? '').split(LANDMARK_MARK);
	const landmark = rest.join(' ').trim();
	const parts = main.split(',').map((p) => p.trim()).filter(Boolean);
	let house = '';
	let street = '';
	let city = '';

	if (parts.length >= 3) {
		[house, street] = parts;
		city = parts.slice(2).join(', ');
		// an older line like "12 Demo Street, Garki, Abuja": the number sits at the front of the first part
		const front = parts[0].match(/^(\S*\d\S*)\s+(.+)$/);

		if (front && !/\d/.test(parts[1] ?? '')) {
			[, house, street] = front;
			city = parts.slice(1).join(', ');
		}
	} else if (parts.length === 2) {
		const front = parts[0].match(/^(\S*\d\S*)\s+(.+)$/);

		if (front) {
			[, house, street] = front;
			[, city] = parts;
		} else {
			[street, city] = parts;
		}
	} else if (parts.length === 1) {
		const front = parts[0].match(/^(\S*\d\S*)\s+(.+)$/);

		if (front) {
			[, house, street] = front;
		} else {
			[street] = parts;
		}
	}

	return { house, street, city, landmark };
}

/** The one line the rest of the platform reads. */
export function composeAddress({ house = '', street = '', city = '', landmark = '' } = {}) {
	const main = [house, street, city].map((p) => String(p).trim()).filter(Boolean).join(', ');
	const mark = String(landmark).trim();

	return mark ? `${main}. Landmark: ${mark}` : main;
}

/** What is wrong with each part, in words a customer understands; {} when the address is good. */
export function addressProblems({ house = '', street = '', city = '', landmark = '' } = {}) {
	const out = {};
	const h = String(house).trim();
	const s = String(street).trim();
	const c = String(city).trim();

	if (!h) out.house = 'Add your house or plot number';
	else if (!/\d/.test(h) && !HOUSE_WORD.test(h)) out.house = 'Use a number, or start with Plot, No, Block or Flat';

	if (!s) out.street = 'Add the street name';
	else if (letters(s) < 3 || /^(.)\1+$/.test(s.replace(/\s/g, ''))) out.street = 'Enter the real street name';

	if (!c) out.city = 'Add your city or area';
	else if (letters(c) < 3 || /^(.)\1+$/.test(c.replace(/\s/g, ''))) out.city = 'Enter your city or area';

	if (String(landmark).trim().length > 80) out.landmark = 'Keep the landmark under 80 characters';

	return out;
}

/** One message for a form schema (zod refine): the first thing missing in the one-line address, or null when it is good. */
export function addressLineProblem(line) {
	const p = addressProblems(parseAddress(line));

	return p.house ?? p.street ?? p.city ?? p.landmark ?? null;
}
