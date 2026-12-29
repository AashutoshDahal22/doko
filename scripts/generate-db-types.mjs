import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import ts from 'typescript';

// Let npm resolve the pinned CLI. Keep the last working types if generation fails.
const types = execSync('supabase gen types typescript --schema public', {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
});
if (!types.includes('export type Database')) throw new Error('Missing Supabase database types');
const source = ts.createSourceFile('database.types.ts', types, ts.ScriptTarget.Latest);
if (source.parseDiagnostics.length) throw new Error('Invalid Supabase type output');
const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
writeFileSync(new URL('../src/lib/database.types.ts', import.meta.url), printer.printFile(source));
