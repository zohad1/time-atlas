import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { CACHE_DIR, SOURCES } from '../config.ts';

/** Returns a source file from the cache, downloading it the first time. */
export async function loadSource(key: keyof typeof SOURCES): Promise<Buffer> {
  const source = SOURCES[key];
  const cached = path.join(CACHE_DIR, source.file);

  const bytes = await readFile(cached).catch(async () => {
    const response = await fetch(source.url);
    if (!response.ok) throw new Error(`Could not download ${source.url}: ${response.status}`);
    const body = Buffer.from(await response.arrayBuffer());
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(cached, body);
    return body;
  });

  const hash = createHash('sha256').update(bytes).digest('hex');
  if (hash !== source.sha256) {
    throw new Error(`${source.file} does not match its expected hash. Delete it and try again.`);
  }
  return bytes;
}

/** Reads the first file in a zip whose name ends with `suffix`. */
export function readZipEntry(zip: Buffer, suffix: string): Buffer {
  const entry = Object.values(unzipSync(zip, { filter: (file) => file.name.endsWith(suffix) }))[0];
  if (!entry) throw new Error(`No ${suffix} file in the archive`);
  return Buffer.from(entry);
}
