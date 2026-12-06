import { useEffect, useState } from 'react';
import { styled } from '@mui/material/styles';
import FusePageSimpleWithMargin from '@fuse/core/FusePageSimple/FusePageSimpleWithMargin';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import DemoHeader from '../realestatePage/shared-components/DemoHeader';

/** The map column keeps a fixed width (it was 30% of the page, so it grew on wide screens); the content column takes the rest. */
const Root = styled(FusePageSimpleWithMargin)(({ theme }) => ({
	[theme.breakpoints.up('lg')]: { '& .FusePageSimple-rightSidebar': { width: 480 } },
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
