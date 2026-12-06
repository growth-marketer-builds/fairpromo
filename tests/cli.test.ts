import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Runs the command line from source. Slow-ish, so each case does one thing.
const dir = mkdtempSync(join(tmpdir(), 'fairpromo-cli-'));
const write = (name: string, text: string) => {
  const f = join(dir, name);
  writeFileSync(f, text);
  return f;
};
const run = (...args: string[]) => {
  const r = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'src/cli/main.ts', ...args], { encoding: 'utf8', cwd: process.cwd() });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const good = write('good.txt', 'Bitcoin is risk-free and your money is fully protected.');

describe('command line: empty input', () => {
  for (const [name, text] of [['empty', ''], ['spaces', '   \n\t \n']] as const) {
    it(`says "Nothing to check" and exits 2 for ${name} input`, () => {
      const r = run('check', write(`${name}.txt`, text));
      expect(r.code).toBe(2);
      expect(r.err).toContain('Nothing to check');
      expect(r.out).toBe('');
    });
  }
  it('also exits 2 with --fail-on none and --fail-on-unread', () => {
    expect(run('check', write('e2.txt', ''), '--fail-on', 'none').code).toBe(2);
    expect(run('check', write('e3.txt', ' '), '--fail-on-unread').code).toBe(2);
  });
});

describe('command line: --version', () => {
  it('prints the package version and exits 0', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
    const r = run('--version');
    expect(r.code).toBe(0);
    expect(r.out.trim()).toBe(pkg.version);
  });
});

describe('command line: bad flag values stop before any report', () => {
  const cases: [string, string[]][] = [
    ['--fail-on', ['--fail-on', 'bogus']],
    ['--format', ['--format', 'pdf']],
    ['--type', ['--type', 'poster']],
    ['--country', ['--country', 'Britain']],
    ['--exclude', ['--exclude', 'xyz']],
    ['--audience', ['--audience', 'everyone']],
    ['--channel', ['--channel', 'carrier-pigeon']],
    ['--product', ['--product', 'beans']],
    ['--packs', ['--packs', 'nope']],
    ['--ai', ['--ai', 'someone']],
  ];
  for (const [flag, extra] of cases) {
    it(`${flag}: short error, exit 2, no report`, () => {
      const r = run('check', good, ...extra);
      expect(r.code).toBe(2);
      expect(r.out).toBe('');
      expect(r.err.startsWith('fairpromo: ')).toBe(true);
      expect(r.err.trim().split('\n').length).toBe(1);
    });
  }
  it('still runs with good values', () => {
    const r = run('check', good, '--country', 'gb,us', '--exclude', 'sg', '--channel', 'email', '--fail-on', 'none');
    expect(r.code).toBe(0);
    expect(r.out).toContain('FairPromo found');
  });
});

describe('npm run demo when the port is taken', () => {
  it('prints one line suggesting PORT, with no stack', async () => {
    const blocker = createServer();
    await new Promise<void>((res) => blocker.listen(0, '127.0.0.1', res));
    const port = (blocker.address() as { port: number }).port;
    try {
      const child = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(port) } });
      let err = '';
      child.stderr.on('data', (d) => (err += d));
      const code = await new Promise<number | null>((res) => child.on('close', res));
      expect(code).toBe(1);
      expect(err.trim().split('\n')).toHaveLength(1);
      expect(err).toContain(`PORT=${port + 1}`);
      expect(err).not.toMatch(/at .*\(|EADDRINUSE|node:/);
    } finally {
      blocker.close();
    }
  }, 20000);
});

describe('command line: country and input errors', () => {
  it('treats --country UK (any case) as GB', () => {
    for (const c of ['UK', 'uk']) {
      const r = run('check', good, '--country', c, '--format', 'json');
      expect(r.err).not.toContain('no rules for UK');
      expect(r.out).not.toContain('no rules for UK');
      expect(r.out).not.toMatch(/"UK"/);
    }
    const uk = run('check', good, '--country', 'UK', '--format', 'json').out;
    const gb = run('check', good, '--country', 'GB', '--format', 'json').out;
    expect(uk).toBe(gb);
  }, 30000);
  it('says plainly when the file is missing', () => {
    const missing = join(dir, 'nope.txt');
    const r = run('check', missing);
    expect(r.code).toBe(2);
    expect(r.err).toContain(`No file at ${missing}.`);
    expect(r.err).not.toContain('ENOENT');
  });
  it('says plainly when the path is a folder', () => {
    const r = run('check', dir);
    expect(r.code).toBe(2);
    expect(r.err).toContain(`${dir} is a folder. Give one file.`);
    expect(r.err).not.toContain('EISDIR');
  });
  it('says plainly when a .docx is not a Word file', () => {
    const r = run('check', write('fake.docx', 'just some text'));
    expect(r.code).toBe(2);
    expect(r.err).toContain("We couldn't read that Word file. Save it again as .docx, or use a .txt file.");
    expect(r.err).not.toMatch(/jszip|http/i);
  });
});
