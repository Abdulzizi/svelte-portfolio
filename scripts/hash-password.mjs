#!/usr/bin/env node
import { hash } from '@node-rs/argon2';

async function readStdin() {
	if (process.stdin.isTTY) return '';
	const chunks = [];
	for await (const c of process.stdin) chunks.push(c);
	return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
}

const password = process.argv[2] ?? (await readStdin());

if (!password) {
	process.stderr.write("usage: npm run hash -- '<password>'   (or pipe via stdin)\n");
	process.exit(1);
}

process.stdout.write((await hash(password)) + '\n');
