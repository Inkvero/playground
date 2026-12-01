// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readmeOf } from '../build/site-plugin';
import { bullets, codeBlocks, firstTable, inlineTokens, parseReadme, parseRendererReadme, sections, tableCells } from '../src/lib/readme';

describe('README parsing', () => {
  it('splits table cells at unescaped pipes only', () => {
    expect(tableCells('| `file` | `File \\| Blob` | | The document. |')).toEqual(['`file`', '`File | Blob`', '', 'The document.']);
  });

  it('ignores headings inside code fences', () => {
    const md = '# T\n\n## A\n\n```sh\n# not a heading\n```\n\n## B\n';
    expect(sections(md).map((s) => s.title)).toEqual(['T', 'A', 'B']);
    expect(codeBlocks(sections(md)[1]!.body)).toEqual([{ lang: 'sh', code: '# not a heading' }]);
  });

  it('reads the first table without its header', () => {
    expect(firstTable('| a | b |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |\n\ntext')).toEqual([['1', '2'], ['3', '4']]);
  });

  it('turns inline markdown into tokens and resolves relative links', () => {
    expect(inlineTokens('See `x`, **y** and [z](../a.md).', 'https://example.org/p/q/')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'code', text: 'x' },
      { kind: 'text', text: ', ' },
      { kind: 'strong', text: 'y' },
      { kind: 'text', text: ' and ' },
      { kind: 'link', text: 'z', href: 'https://example.org/p/a.md' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('throws when a section the site relies on is missing', () => {
    expect(() => parseReadme('# @x/y\n\nIntro.\n')).toThrow(/Install/);
  });

  it.each(['@inkvero/pdf-viewer', '@inkvero/pdf-editor'])('reads the installed %s README', (pkg) => {
    const docs = parseReadme(readmeOf(pkg));
    expect(docs.name).toBe(pkg);
    expect(docs.install).toContain(`npm install ${pkg}`);
    expect(docs.assets).toContain('inkvero-copy-assets');
    expect(docs.usage).toContain(`from '${pkg}'`);
    expect(docs.usage).toContain(`'${pkg}/style.css'`);
    const props = docs.props.map((p) => p.name);
    expect(props).toEqual(expect.arrayContaining(['file', 'assets', 'onDocumentLoad', 'onError']));
    expect(docs.handle.length).toBeGreaterThan(10);
  });

  describe('renderer README', () => {
    it('reads the installed @inkvero/pdf-renderer README', () => {
      const docs = parseRendererReadme(readmeOf('@inkvero/pdf-renderer'));
      expect(docs.name).toBe('@inkvero/pdf-renderer');
      expect(docs.install).toContain('npm install @inkvero/pdf-renderer');
      expect(docs.example).toContain("from '@inkvero/pdf-renderer'");
      expect(docs.example).toContain('render(');
      expect(docs.options.map((o) => o.name)).toEqual(['fonts', 'assets', 'limits', 'timeoutMs', 'signal']);
      expect(docs.errors).toEqual([
        'DOCUMENT_INVALID',
        'MISSING_GLYPH',
        'ASSET_INVALID',
        'LIMIT_EXCEEDED',
        'TIMEOUT',
        'ABORTED',
        'LAYOUT_IMPOSSIBLE',
        'INTERNAL',
      ]);
      expect(docs.doesNot.some((b) => b.includes('justified'))).toBe(true);
      expect(docs.does.length).toBeGreaterThan(0);
      expect(docs.limits[0]!.name).toBe('maxPages');
    });

    const fixture = [
      '# @x/r',
      '',
      'Intro.',
      '',
      '## Install',
      '',
      '```sh',
      'npm install @x/r',
      '```',
      '',
      '## Example',
      '',
      '```js',
      "import { render } from '@x/r';",
      '```',
      '',
      '## Options',
      '',
      '| Option | Description |',
      '| --- | --- |',
      '| `fonts` | Fonts. |',
      '',
      '## What it does',
      '',
      '- Blocks.',
      '',
      '## What it does not do',
      '',
      '- No justified text.',
      '',
      '## Errors',
      '',
      'Codes: `TIMEOUT` and `INTERNAL`.',
      '',
      '## Limits',
      '',
      '| Limit | Default |',
      '| --- | --- |',
      '| `maxPages` | 200 |',
      '',
    ].join('\n');

    it('parses a minimal fixture and keeps the two "What it does" sections apart', () => {
      const docs = parseRendererReadme(fixture);
      expect(docs.does).toEqual(['Blocks.']);
      expect(docs.doesNot).toEqual(['No justified text.']);
    });

    it.each(['Install', 'Example', 'Options', 'What it does', 'What it does not do', 'Errors'])('throws when "%s" is missing', (title) => {
      const md = fixture.replace(new RegExp(`^## ${title}$`, 'm'), '## Renamed');
      expect(() => parseRendererReadme(md)).toThrow(new Error(`README of @x/r: no "${title}" section`));
    });

    it('parses a README without a Limits section', () => {
      expect(parseRendererReadme(fixture.replace(/^## Limits$[\s\S]*$/m, '')).limits).toEqual([]);
    });

    it('throws for an empty options table, no error codes and no example code', () => {
      expect(() => parseRendererReadme(fixture.replace('| `fonts` | Fonts. |\n', ''))).toThrow(
        new Error('README of @x/r: empty options table'),
      );
      expect(() => parseRendererReadme(fixture.replace('Codes: `TIMEOUT` and `INTERNAL`.', 'None.'))).toThrow(
        new Error('README of @x/r: no error codes'),
      );
      expect(() => parseRendererReadme(fixture.replace("```js\nimport { render } from '@x/r';\n```", 'text'))).toThrow(
        new Error('README of @x/r: no code in "Example"'),
      );
    });

    it('lists top-level bullets only', () => {
      expect(bullets('- a\n  - nested\n- b  \ntext')).toEqual(['a', 'b']);
    });
  });
});
