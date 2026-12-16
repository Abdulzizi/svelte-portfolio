import { basename } from 'node:path';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { cvFiles, type CvFile } from './db/schema';

export const MAX_CV_BYTES = 4 * 1024 * 1024;

export async function validateCvFile(file: File): Promise<Buffer> {
	if (file.size === 0) throw new Error('Choose a PDF.');
	if (file.size > MAX_CV_BYTES) throw new Error('CV must be 4 MB or smaller.');
	if (file.type !== 'application/pdf' && file.type !== 'application/x-pdf' && file.type !== '') {
		throw new Error('CV must be a PDF.');
	}
	const bytes = Buffer.from(await file.arrayBuffer());
	if (bytes.subarray(0, 5).toString('latin1') !== '%PDF-') {
		throw new Error('File is not a valid PDF.');
	}
	return bytes;
}

export async function getCvMeta(): Promise<Pick<CvFile, 'filename' | 'size' | 'updatedAt'> | null> {
	const [row] = await db
		.select({ filename: cvFiles.filename, size: cvFiles.size, updatedAt: cvFiles.updatedAt })
		.from(cvFiles)
		.where(eq(cvFiles.id, 'current'))
		.limit(1);
	return row ?? null;
}

export async function getCvFile(): Promise<CvFile | null> {
	const [row] = await db.select().from(cvFiles).where(eq(cvFiles.id, 'current')).limit(1);
	return row ?? null;
}

export async function saveCvFile(file: File): Promise<void> {
	const data = await validateCvFile(file);
	const rawName = basename(file.name || '').replace(/[^\w.\- ]+/g, '_').trim();
	const filename = rawName && rawName.toLowerCase().endsWith('.pdf') ? rawName : 'abdul-jawad-azizi-cv.pdf';
	await db
		.insert(cvFiles)
		.values({
			id: 'current',
			filename,
			data,
			size: data.byteLength,
			updatedAt: new Date()
		})
		.onConflictDoUpdate({
			target: cvFiles.id,
			set: { filename, data, size: data.byteLength, updatedAt: new Date() }
		});
}

export async function deleteCvFile(): Promise<void> {
	await db.delete(cvFiles).where(eq(cvFiles.id, 'current'));
}
