import { promises as fs } from 'fs';
import path from 'path';
import { GroupInfo, OutputFormat } from './types.js';

export async function writeOutput(groups: GroupInfo[], format: OutputFormat, filePath: string): Promise<void> {
  const resolvedPath = path.resolve(filePath);
  await fs.mkdir(path.dirname(resolvedPath), { recursive: true });

  if (format === 'csv') {
    await fs.writeFile(resolvedPath, toCsv(groups), 'utf8');
  } else {
    await fs.writeFile(resolvedPath, JSON.stringify(groups, null, 2), 'utf8');
  }
}

function toCsv(groups: GroupInfo[]): string {
  const header = ['keyword', 'name', 'url', 'memberCount', 'description', 'topics'];
  const rows = groups.map((group) =>
    [
      group.keyword,
      group.name,
      group.url,
      group.memberCount ?? '',
      group.description ?? '',
      group.topics.join('; ')
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
