import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(resolve(__dirname, path), 'utf8');

// The source carries its own copy of the version; a release bumps only package.json.
describe('the reported version', () => {
  it('is the published one', () => {
    const { version } = JSON.parse(read('../../package.json')) as { version: string };
    const source = read('../../src/server.ts');
    expect(source).toContain(`const VERSION = '${version}';`);
  });
});
