import { describe, expect, it } from 'vitest';
import { describeJsonError, findJsonErrorOffset, formatJson } from '../src/tools/format-json/logic';
import { csvToJson, detectDelimiter, jsonToCsv, parseCsv } from '../src/tools/csv-json/logic';
import { base64ToBytes, decodeText, encodeText } from '../src/tools/base64/logic';
import { convertCase, splitWords } from '../src/tools/case-converter/logic';
import { countSentences, formatMinutes, textStats, topWords } from '../src/tools/word-counter/logic';
import { decodeUrl, encodeUrl, urlParts } from '../src/tools/url-encode/logic';
import { findMatch, hashBytes, normaliseChecksum } from '../src/tools/hash-generator/logic';
import { UUID_RE, formatUuid, uuidV4, uuidV7 } from '../src/tools/uuid-generator/logic';
import { contrastRatio, formatColor, parseColor } from '../src/tools/color-converter/logic';
import { qrMatrix, qrSvg } from '../src/tools/qr-code-generator/logic';
import { exportDocument, previewDocument, renderMarkdown } from '../src/tools/markdown-preview/logic';

describe('JSON', () => {
  it('formats, minifies and sorts', () => {
    expect(formatJson('{"b":1,"a":[1]}', { indent: '2', sortKeys: false })).toBe('{\n  "b": 1,\n  "a": [\n    1\n  ]\n}');
    expect(formatJson('{ "b": 1, "a": 2 }', { indent: 'min', sortKeys: true })).toBe('{"a":2,"b":1}');
    expect(formatJson('\ufeff[1]', { indent: 'tab', sortKeys: false })).toBe('[\n\t1\n]');
  });
  it('locates errors by line and column', () => {
    const bad = '{\n  "a": 1,\n  "b": [1, 2,,]\n}';
    expect(findJsonErrorOffset(bad)).toBe(25);
    expect(findJsonErrorOffset('{"a": [1, {"b": null}]}')).toBeNull();
    let err: unknown;
    try {
      JSON.parse(bad);
    } catch (e) {
      err = e;
    }
    const info = describeJsonError(err, bad);
    expect(info.line).toBe(3);
    expect(info.column).toBe(14);
    expect(info.message).toMatch(/^Line 3, column 14/);
    expect(describeJsonError(new SyntaxError('x'), '{"a":1').message).toMatch(/ends too early/);
    expect(describeJsonError(new SyntaxError('x'), '   ').message).toMatch(/empty/);
  });
});

describe('CSV', () => {
  it('parses quotes, escaped quotes and newlines', () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\n"multi\nline",2\n', ',')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['multi\nline', '2'],
    ]);
    expect(() => parseCsv('"open', ',')).toThrow(/never closed/);
  });
  it('detects delimiters', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
    expect(detectDelimiter('a\tb')).toBe('\t');
    expect(detectDelimiter('"x,y";z')).toBe(';');
  });
  it('converts both ways', () => {
    expect(csvToJson('name,age,ok\nAda,36,true\n', { delimiter: 'auto', header: true, typed: true })).toEqual([{ name: 'Ada', age: 36, ok: true }]);
    expect(csvToJson('1,2', { delimiter: ',', header: false, typed: false })).toEqual([['1', '2']]);
    expect(jsonToCsv('[{"a":1,"b":"x,y"},{"a":2,"c":{"d":1}}]', ',')).toBe('a,b,c\r\n1,"x,y",\r\n2,,"{""d"":1}"');
    expect(jsonToCsv('[[1,2],[3,4]]', ';')).toBe('1;2\r\n3;4');
    expect(() => jsonToCsv('[1,2]', ',')).toThrow(/array of objects/);
  });
});

describe('Base64', () => {
  it('round-trips Unicode and URL-safe text', () => {
    expect(encodeText('héllo ✓')).toBe('aMOpbGxvIOKckw==');
    expect(decodeText('aMOpbGxvIOKckw==')).toBe('héllo ✓');
    expect(encodeText('??>', true)).toBe('Pz8-');
    expect(decodeText('Pz8-')).toBe('??>');
    expect([...base64ToBytes('data:text/plain;base64,AAE=')]).toEqual([0, 1]);
  });
  it('rejects junk', () => {
    expect(() => base64ToBytes('ab$c')).toThrow(/not a Base64 character/);
    expect(() => base64ToBytes('abcde')).toThrow(/wrong length/);
    expect(() => decodeText('//79')).toThrow(/binary/);
  });
});

describe('case converter', () => {
  it('splits identifiers', () => {
    expect(splitWords('parseHTTPResponse_v2 now')).toEqual(['parse', 'HTTP', 'Response', 'v2', 'now']);
  });
  it('converts', () => {
    const s = 'the lord of the rings. a tale';
    expect(convertCase(s, 'title')).toBe('The Lord of the Rings. A Tale');
    expect(convertCase('HELLO world. how ARE you?', 'sentence')).toBe('Hello world. How are you?');
    expect(convertCase('Hello big World', 'camel')).toBe('helloBigWorld');
    expect(convertCase('Hello big World', 'pascal')).toBe('HelloBigWorld');
    expect(convertCase('helloBigWorld', 'snake')).toBe('hello_big_world');
    expect(convertCase('Hello Big World', 'kebab')).toBe('hello-big-world');
    expect(convertCase('hello big', 'constant')).toBe('HELLO_BIG');
    expect(convertCase('straße', 'upper')).toBe('STRASSE');
    expect(convertCase('AbC', 'invert')).toBe('aBc');
  });
});

describe('word counter', () => {
  it('counts', () => {
    const s = textStats('Hello world. This is a test!\n\nSecond paragraph here.');
    expect(s.words).toBe(9);
    expect(s.sentences).toBe(3);
    expect(s.paragraphs).toBe(2);
    expect(s.lines).toBe(3);
    expect(textStats('').words).toBe(0);
    expect(textStats('👍🏽 ok').characters).toBe(4);
    expect(countSentences('Mr Smith went.  Then left')).toBe(2);
    expect(formatMinutes(0.2)).toBe('under a minute');
    expect(topWords('apple pie and apple tart and apple')).toEqual([{ word: 'apple', count: 3 }]);
  });
});

describe('URL encoding', () => {
  it('encodes and decodes', () => {
    expect(encodeUrl('a b&c/d', 'component')).toBe('a%20b%26c%2Fd');
    expect(encodeUrl('a b', 'component', true)).toBe('a+b');
    expect(encodeUrl('https://x.y/a b?q=1&r=é', 'full')).toBe('https://x.y/a%20b?q=1&r=%C3%A9');
    expect(decodeUrl('a+b%20c', 'component', true)).toBe('a b c');
    expect(() => decodeUrl('100%', 'component')).toThrow(/invalid escape/);
  });
  it('splits URLs', () => {
    const p = urlParts('https://ex.com/p%20q?a=1&b=two%20words#top');
    expect(p?.host).toBe('ex.com');
    expect(p?.pathname).toBe('/p q');
    expect(p?.params).toEqual([['a', '1'], ['b', 'two words']]);
    expect(urlParts('not a url')).toBeNull();
  });
});

describe('hashing', () => {
  it('matches known SHA-256 and checks checksums', async () => {
    const h = await hashBytes(new TextEncoder().encode('abc'));
    expect(h['SHA-256']).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(h['SHA-1']).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(findMatch(h, 'SHA256 (abc) = BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD')).toBe('SHA-256');
    expect(findMatch(h, 'deadbeef'.repeat(8))).toBeNull();
    expect(normaliseChecksum('AB:CD')).toBe('');
  });
});

describe('UUIDs', () => {
  it('generates valid v4 and ordered v7', () => {
    expect(uuidV4()).toMatch(UUID_RE);
    expect(uuidV4()[14]).toBe('4');
    const a = uuidV7(1_700_000_000_000);
    const b = uuidV7(1_700_000_000_000);
    const c = uuidV7(1_700_000_000_001);
    expect(a).toMatch(UUID_RE);
    expect(a[14]).toBe('7');
    expect(a < b && b < c).toBe(true);
    expect(a.startsWith('018bcfe5-6800')).toBe(true);
    expect(formatUuid('0a1b2c3d-0000-4000-8000-000000000000', { uppercase: true, hyphens: false, braces: true })).toBe('{0A1B2C3D000040008000000000000000}');
  });
});

describe('colours', () => {
  it('parses every supported syntax to the same colour', () => {
    for (const s of ['#7750e2', '7750E2', 'rgb(119 80 226)', 'rgb(119, 80, 226)', 'hsl(256 72% 60%)']) {
      expect(formatColor(parseColor(s)).hex, s).toBe('#7750e2');
    }
    expect(formatColor(parseColor('#fff8')).rgb).toBe('rgb(255 255 255 / 53%)');
    const ok = formatColor(parseColor('#7750e2')).oklch;
    expect(formatColor(parseColor(ok)).hex).toBe('#7750e2');
    expect(() => parseColor('nope')).toThrow(/not a colour/);
  });
  it('computes WCAG contrast', () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 5);
    expect(contrastRatio({ r: 119, g: 119, b: 119 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(4.48, 2);
  });
});

describe('QR codes', () => {
  it('encodes text into a square matrix and SVG', () => {
    const m = qrMatrix('https://example.com', 'M');
    expect(m.size).toBe(25);
    expect(m.modules.length).toBe(25);
    const svg = qrSvg(m, 4);
    expect(svg).toContain('viewBox="0 0 33 33"');
    expect(svg).not.toMatch(/<script|on\w+=/i);
  });
});

describe('Markdown', () => {
  it('renders GFM and wraps it in a locked-down document', () => {
    const html = renderMarkdown('# Hi\n\n- [x] done\n\n| a |\n| - |\n| 1 |');
    expect(html).toContain('<h1>Hi</h1>');
    expect(html).toContain('<table>');
    expect(html).toContain('checkbox');
    const doc = previewDocument(html, false);
    expect(doc).toContain("default-src 'none'");
    expect(exportDocument(html, 'A <b>')).toContain('<title>A &lt;b&gt;</title>');
  });
});
