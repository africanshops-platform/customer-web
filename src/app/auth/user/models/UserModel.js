import _ from '@lodash';

/**
 * Creates a new user object with the specified data.
 */
function UserModel(data) {
	data = data || {};
	return _.defaults(data, {
		uid: '',
		role: null, // guest
		data: {
			displayName: '', // never a placeholder name: logged out shows nothing, signed in shows the name saved on the server
			photoURL: '',
			shopemail: '',
			email: '',

			shortcuts: [],
			settings: {}
		}
	});
}

export default UserModel;
