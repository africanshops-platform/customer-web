import { lazy } from 'react';

const AskForBulk = lazy(() => import('./AskForBulk'));
const MyBulkRequests = lazy(() => import('./MyBulkRequests'));

/** reg-329: one buyer asks for more than one seller has; sellers of one market fill it together. */
const bulkPagesConfig = {
	settings: {
		layout: {
			config: {
				navbar: { display: false },
				toolbar: { display: true },
				footer: { display: false },
				leftSidePanel: { display: false },
				rightSidePanel: { display: false }
			}
		}
	},
	routes: [
		{ path: 'bulk-requests/user', element: <MyBulkRequests /> },
		{ path: 'bulk-requests/user/new', element: <AskForBulk /> },
		{ path: 'bulk-requests/user/:requestId/view', element: <MyBulkRequests /> }
	]
};

export default bulkPagesConfig;
