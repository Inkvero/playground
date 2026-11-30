// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readmeOf } from '../build/site-plugin';
import { codeBlocks, firstTable, inlineTokens, parseReadme, sections, tableCells } from '../src/lib/readme';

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
});
