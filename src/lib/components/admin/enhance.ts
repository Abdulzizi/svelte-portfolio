import type { ActionResult } from '@sveltejs/kit';
import { tick } from 'svelte';

export function actionError(result: ActionResult): string {
	if (result.type === 'failure') return String(result.data?.error ?? 'Action failed.');
	if (result.type === 'error') return result.error?.message ?? 'Action failed.';
	return '';
}

export async function focusInvalid(result: ActionResult, form: HTMLFormElement) {
	if (result.type !== 'failure') return;
	await tick();
	form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
