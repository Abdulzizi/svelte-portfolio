export function projectDescription(p: { role: string; impact: string; problem: string; stack: string[] }): string {
	const parts = [p.impact.trim(), p.role.trim()];
	if (p.stack.length) parts.push(`Built with ${p.stack.slice(0, 4).join(', ')}`);
	if (p.problem.trim()) parts.push(p.problem.trim());
	const full = parts.filter(Boolean).join('. ').replace(/\.\.+/g, '.').replace(/\s+/g, ' ').trim();
	if (full.length <= 155) return full;
	const cut = full.slice(0, 154);
	const sp = cut.lastIndexOf(' ');
	return (sp > 100 ? cut.slice(0, sp) : cut).replace(/[.,;:]+$/, '') + '…';
}
