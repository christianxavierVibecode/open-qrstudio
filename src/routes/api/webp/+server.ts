import sharp from 'sharp';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	let body: { svg?: unknown; size?: unknown };
	try {
		body = await request.json();
	} catch {
		return new Response('Invalid JSON body', { status: 400 });
	}

	if (typeof body.svg !== 'string' || !body.svg.trim().startsWith('<svg')) {
		return new Response('Invalid SVG payload', { status: 400 });
	}

	const rawSize = typeof body.size === 'number' ? body.size : 2048;
	const size = Math.max(256, Math.min(4096, Math.round(rawSize)));

	try {
		const webpBuffer = await sharp(new TextEncoder().encode(body.svg), { density: 300 })
			.resize(size, size, { fit: 'contain' })
			.webp({ quality: 82, effort: 4 })
			.toBuffer();

		return new Response(new Uint8Array(webpBuffer), {
			status: 200,
			headers: {
				'Content-Type': 'image/webp',
				'Cache-Control': 'no-store'
			}
		});
	} catch {
		return new Response('Failed to convert SVG to WEBP', { status: 500 });
	}
};
