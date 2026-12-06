import { Link } from 'react-router-dom';
import { helpUrl } from './help';
import './help.css';

/** The way into help from an order, stay or repair job. `items` ({id, name}) can be picked on the next screen. */
function GetHelp({ type, id, items = [], label, floating = false }) {
	if (!id) return null;
	return (
		<Link to={helpUrl(type, id)} state={{ items, label }} className={floating ? 'agh-get agh-float' : 'agh-get'}>
			🛟 Get help
		</Link>
	);
}

export default GetHelp;
