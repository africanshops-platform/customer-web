import { lazy } from 'react';

const AgroMapPage = lazy(() => import('./AgroMapPage'));
const AgroProducerPage = lazy(() => import('./AgroProducerPage'));

/** reg-441: AgroTerraYield for buyers: what is growing where, and when it is ready. Public. */
const agroPagesConfig = {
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
	auth: null, // guests too
	routes: [
		{ path: 'agroterra', element: <AgroMapPage /> },
		{ path: 'agroterra/:producerId', element: <AgroProducerPage /> }
	]
};

export default agroPagesConfig;
