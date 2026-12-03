import { describe, expect, it } from 'vitest';
import { checkBundle, initialFiles } from './check-bundle.mjs';

const HTML = `<!doctype html><html><head>
<script type="module" crossorigin src="/assets/index-a1.js"></script>
<link rel="modulepreload" crossorigin href="/assets/react-b2.js">
<link rel="modulepreload" crossorigin href="/assets/vendor-c3.js">
<link rel="stylesheet" crossorigin href="/assets/index-d4.css">
<script>/* inline */</script>
</head></html>`;

const BUDGET = { initialScripts: 100, styles: 10, lazyChunk: 20 };

describe('initialFiles', () => {
  it('finds the entry script, its preloads and the stylesheets', () => {
    expect(initialFiles(HTML)).toEqual({
      scripts: ['assets/index-a1.js', 'assets/react-b2.js', 'assets/vendor-c3.js'],
      styles: ['assets/index-d4.css'],
    });
  });
});

describe('checkBundle', () => {
  it('accepts sizes within the budget', () => {
    expect(
      checkBundle({ initialScripts: 99, styles: 10, lazy: { 'assets/a.js': 20 } }, BUDGET),
    ).toEqual([]);
  });

  it('reports everything over the budget', () => {
    expect(
      checkBundle({ initialScripts: 120.04, styles: 11, lazy: { 'assets/big.js': 25.5 } }, BUDGET),
    ).toEqual([
      'JavaScript for the first page is 120.0 kB gzipped, over the budget of 100 kB.',
      'CSS is 11.0 kB gzipped, over the budget of 10 kB.',
      'assets/big.js is 25.5 kB gzipped, over the budget of 20 kB.',
    ]);
  });

  it('uses the published budget by default', () => {
    expect(checkBundle({ initialScripts: 1, styles: 1, lazy: {} })).toEqual([]);
  });
});
