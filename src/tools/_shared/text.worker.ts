/// <reference lib="webworker" />
/**
 * Text/data worker: big inputs (JSON, CSV, files to hash or encode) are read and processed here,
 * so the page never reads files over the main-thread limit itself.
 */
import { serve } from '../../lib/worker-host';
import { describeJsonError, formatJson, stripBom, type Indent } from '../format-json/logic';
import { csvToJson, jsonToCsv, type CsvToJsonOptions, type Delimiter } from '../csv-json/logic';
import { bytesToBase64 } from '../base64/logic';
import { hashBytes, type Algorithm } from '../hash-generator/logic';

export const PREVIEW_LIMIT = 400_000;

type Source = { readonly text: string } | { readonly file: File };

export type TextJobInput =
  | { readonly mode: 'json'; readonly source: Source; readonly indent: Indent; readonly sortKeys: boolean }
  | { readonly mode: 'csv-to-json'; readonly source: Source; readonly options: CsvToJsonOptions; readonly indent: Indent }
  | { readonly mode: 'json-to-csv'; readonly source: Source; readonly delimiter: Delimiter }
  | { readonly mode: 'base64-file'; readonly file: File; readonly urlSafe: boolean; readonly dataUrl: boolean }
  | { readonly mode: 'hash-file'; readonly file: File };

export interface TextOutput {
  readonly kind: 'text';
  /** Whole output if short, else the first PREVIEW_LIMIT characters. */
  readonly preview: string;
  readonly truncated: boolean;
  readonly blob: Blob;
  readonly inputBytes: number;
  readonly detail?: string;
}

export interface HashOutput {
  readonly kind: 'hash';
  readonly hashes: Record<Algorithm, string>;
  readonly inputBytes: number;
}

export type TextJobResult = TextOutput | HashOutput;

function textOut(out: string, type: string, inputBytes: number, detail?: string): TextOutput {
  const truncated = out.length > PREVIEW_LIMIT;
  return {
    kind: 'text',
    preview: truncated ? out.slice(0, PREVIEW_LIMIT) : out,
    truncated,
    blob: new Blob([out], { type }),
    inputBytes,
    ...(detail !== undefined && { detail }),
  };
}

serve<TextJobInput, TextJobResult>(async (input, ctx) => {
  const read = async (source: Source): Promise<{ text: string; bytes: number }> => {
    if ('text' in source) return { text: source.text, bytes: new TextEncoder().encode(source.text).length };
    ctx.step(`Reading ${source.file.name}`);
    const text = await source.file.text();
    return { text, bytes: source.file.size };
  };

  switch (input.mode) {
    case 'json': {
      const { text, bytes } = await read(input.source);
      ctx.step('Parsing JSON');
      ctx.progress(30, 'Parsing JSON');
      let out: string;
      try {
        out = formatJson(text, { indent: input.indent, sortKeys: input.sortKeys });
      } catch (e) {
        throw new Error(describeJsonError(e, stripBom(text)).message);
      }
      ctx.step('Preparing the result');
      return { result: textOut(out, 'application/json', bytes) };
    }
    case 'csv-to-json': {
      const { text, bytes } = await read(input.source);
      ctx.step('Parsing CSV');
      const rows = csvToJson(text, input.options);
      ctx.step('Writing JSON');
      const space = input.indent === 'min' ? undefined : input.indent === 'tab' ? '\t' : Number(input.indent);
      return { result: textOut(JSON.stringify(rows, null, space), 'application/json', bytes, `${rows.length} row${rows.length === 1 ? '' : 's'}`) };
    }
    case 'json-to-csv': {
      const { text, bytes } = await read(input.source);
      ctx.step('Parsing JSON');
      let csv: string;
      try {
        csv = jsonToCsv(stripBom(text), input.delimiter);
      } catch (e) {
        if (e instanceof SyntaxError) throw new Error(describeJsonError(e, stripBom(text)).message);
        throw e;
      }
      const lines = csv === '' ? 0 : csv.split('\r\n').length;
      return { result: textOut(csv, 'text/csv', bytes, `${lines} line${lines === 1 ? '' : 's'}`) };
    }
    case 'base64-file': {
      ctx.step(`Reading ${input.file.name}`);
      const bytes = new Uint8Array(await input.file.arrayBuffer());
      ctx.step('Encoding to Base64');
      const b64 = bytesToBase64(bytes, input.urlSafe);
      const out = input.dataUrl ? `data:${input.file.type || 'application/octet-stream'};base64,${b64}` : b64;
      return { result: textOut(out, 'text/plain', input.file.size) };
    }
    case 'hash-file': {
      ctx.step(`Reading ${input.file.name}`);
      const bytes = await input.file.arrayBuffer();
      ctx.step('Hashing');
      ctx.progress(50, 'Hashing');
      return { result: { kind: 'hash', hashes: await hashBytes(bytes), inputBytes: input.file.size } };
    }
  }
});
