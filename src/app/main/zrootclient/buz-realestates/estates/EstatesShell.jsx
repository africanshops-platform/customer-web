import { useEffect, useState } from 'react';
import { styled } from '@mui/material/styles';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import DemoHeader from '../realestatePage/shared-components/DemoHeader';

/**
 * The shared margin page keeps 160px blank each side and sizes the panels as a share of what is left. Here the blank on the right goes to the
 * centre column: the filters stay 320px and the map 480px, so only the content grows.
 */
const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	[theme.breakpoints.up('md')]: {
		'& .FusePageSimple-wrapper': { marginRight: 0, width: 'calc(100% - 160px)', minWidth: 0 }, // only the left 160px blank is kept
		'& .FusePageSimple-leftSidebar': { width: 320 },
		'& .FusePageSimple-rightSidebar': { width: 480 }
	},
	'& .FusePageSimple-header': {
		backgroundColor: theme.palette.background.paper,
		borderBottomWidth: 1,
		borderStyle: 'solid',
		borderColor: theme.palette.divider
	}
}));

/**
 * launch-75: the three-column layout of the approved estate drawings (customer-estates-v2, screens 4 and 5):
 * filters left, content centre, map right. Same shell as the listings page, so only the content and the map scroll.
 */
export default function EstatesShell({ left, children, right }) {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const [leftOpen, setLeftOpen] = useState(!isMobile);
	const [rightOpen, setRightOpen] = useState(!isMobile);
	useEffect(() => {
		setLeftOpen(!isMobile);
		setRightOpen(!isMobile);
	}, [isMobile]);

	return (
		<Root
			header={<DemoHeader leftSidebarToggle={() => setLeftOpen((o) => !o)} rightSidebarToggle={() => setRightOpen((o) => !o)} />}
			content={<div className="w-full p-16 md:p-24">{children}</div>}
			leftSidebarOpen={leftOpen}
			leftSidebarOnClose={() => setLeftOpen(false)}
			leftSidebarContent={<div className="p-16">{left}</div>}
			rightSidebarOpen={rightOpen}
			rightSidebarOnClose={() => setRightOpen(false)}
			rightSidebarContent={right}
			scroll="content"
		/>
	);
}
