export function toggleTheme(): 'light' | 'dark' {
	const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
	document.documentElement.dataset.theme = next;
	try {
		localStorage.setItem('aj-theme', next);
	} catch {}
	return next;
}
