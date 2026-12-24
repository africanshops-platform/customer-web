import { addressProblems, parseAddress } from './address';

const LABELS = {
	name: 'full name',
	phone: 'phone number',
	orderCountryDestination: 'country',
	orderStateProvinceDestination: 'state',
	orderLgaDestination: 'LGA',
	orderMarketPickupDestination: 'market pickup point'
};

/** Everything the form's own rules still refuse, in words, so a grey Pay button always says why. */
export function checkoutNeeds(schema, values = {}) {
	const result = schema.safeParse(values);

	if (result.success) return [];
	const keys = [...new Set(result.error.issues.map((issue) => issue.path[0]))];

	return keys.flatMap((key) => {
		if (key !== 'address') return [LABELS[key] ?? String(key)];
		const problems = addressProblems(parseAddress(values.address));

		return [problems.house && 'house or plot number', problems.street && 'street', problems.city && 'city or area', problems.landmark && 'a shorter landmark'].filter(Boolean);
	});
}
