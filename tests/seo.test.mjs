import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectDescription } from '../src/lib/seo.ts';

test('expands short impact with role, up to 4 stack items, and problem', () => {
	const desc = projectDescription({
		impact: '19M users',
		role: 'Lead Developer',
		stack: ['Laravel', 'Vue', 'Postgres', 'Redis', 'Docker'],
		problem: 'Legacy app had high downtime.'
	});
	assert.equal(desc, '19M users. Lead Developer. Built with Laravel, Vue, Postgres, Redis. Legacy app had high downtime.');
});

test('truncates long problem cleanly to <= 155 chars without trailing punctuation', () => {
	const desc = projectDescription({
		impact: '19M users',
		role: 'Full Stack Developer',
		stack: ['Laravel', 'Vue'],
		problem: 'Rebuilding a massive legacy petition platform with strict zero-downtime constraints across multiple databases and edge caches without breaking existing links'
	});
	assert.ok(desc.length <= 155, `Expected <= 155, got ${desc.length}`);
	assert.ok(desc.endsWith('…'));
	assert.ok(!/[.,;:]+…$/.test(desc));
});

test('handles empty stack and empty problem cleanly without double dots', () => {
	const desc = projectDescription({
		impact: 'Launched v2.',
		role: 'Solo Engineer',
		stack: [],
		problem: '   '
	});
	assert.equal(desc, 'Launched v2. Solo Engineer');
});
