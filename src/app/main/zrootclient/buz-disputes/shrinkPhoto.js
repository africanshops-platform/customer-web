const MAX_SIDE = 1280;

/** A chosen picture, made small enough to send: at most 1280 px on the long side, as a JPEG data URI. Rejects a file that is not a picture. */
export function shrinkPhoto(file) {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
			const canvas = document.createElement('canvas');
			canvas.width = Math.round(img.width * scale);
			canvas.height = Math.round(img.height * scale);
			canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
			URL.revokeObjectURL(url);
			resolve(canvas.toDataURL('image/jpeg', 0.8));
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error('not a picture'));
		};
		img.src = url;
	});
}
