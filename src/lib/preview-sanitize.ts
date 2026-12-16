import { SANITIZE_ATTRS, SANITIZE_TAGS } from '$lib/sanitize-allowlist';

export type Sanitizer = (html: string) => string;

let cached: Promise<Sanitizer> | null = null;

function isAllowedPreviewImage(src: string): boolean {
	if (src.startsWith('/') && !src.startsWith('//')) return true;
	try {
		const url = new URL(src);
		if (url.protocol === 'https:') return true;
		if (typeof window !== 'undefined' && url.protocol === 'http:' && url.origin === window.location.origin) {
			return true;
		}
	} catch {
		return false;
	}
	return false;
}

export function loadSanitizer(): Promise<Sanitizer> {
	if (!cached) {
		cached = import('dompurify').then(({ default: DOMPurify }) => {
			DOMPurify.addHook('afterSanitizeAttributes', (node) => {
				if (node.tagName === 'A') node.setAttribute('rel', 'noopener noreferrer');
				if (node.tagName === 'IMG') {
					if (!isAllowedPreviewImage(node.getAttribute('src') ?? '')) node.remove();
					else node.setAttribute('loading', 'lazy');
				}
			});
			return (html: string) =>
				DOMPurify.sanitize(html, {
					ALLOWED_TAGS: [...SANITIZE_TAGS],
					ALLOWED_ATTR: [...SANITIZE_ATTRS.a, ...SANITIZE_ATTRS.img] as string[],
					ALLOWED_URI_REGEXP: /^(?:https?|mailto):|^\//i,
					ALLOW_DATA_ATTR: false
				});
		});
	}
	return cached;
}
