import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function readTable(root, path) {
    const text = await readFile(join(root, path), 'utf8');
    const [header, ...lines] = text.trimStart().split(/\r?\n/u);
    const columns = header.split('\t');
    return lines
        .filter((line) => line.trim())
        .map((line) => {
            const cells = line.split('\t');
            return Object.fromEntries(columns.map((key, i) => [key, cells[i]?.trim()]));
        });
}
