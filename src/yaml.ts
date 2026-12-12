/**
 * Minimal zero-dependency YAML parser for ContribDex configuration files.
 * Supports nested mappings, block sequences (scalars and objects), quoted strings,
 * numbers, booleans, nulls, inline empty []/{}, and # comments.
 */

interface Line {
  indent: number;
  text: string;
  lineNo: number;
}

function stripComment(raw: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && raw[i - 1] !== '\\') {
      inDouble = !inDouble;
    } else if (ch === '#' && !inSingle && !inDouble) {
      if (i === 0 || /\s/.test(raw[i - 1])) {
        return raw.slice(0, i);
      }
    }
  }
  return raw;
}

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === '[]') return [];
  if (s === '{}') return {};

  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }

  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1).replace(/''/g, "'");
  }

  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) {
    return Number(s);
  }

  return s;
}

function splitKeyValue(text: string): { key: string; rest: string } | null {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && text[i - 1] !== '\\') {
      inDouble = !inDouble;
    } else if (ch === ':' && !inSingle && !inDouble) {
      const next = text[i + 1];
      if (next === undefined || next === ' ' || next === '\t') {
        const rawKey = text.slice(0, i).trim();
        const key = String(parseScalar(rawKey));
        const rest = text.slice(i + 1).trim();
        return { key, rest };
      }
    }
  }
  return null;
}

function tokenize(input: string): Line[] {
  const lines: Line[] = [];
  const rawLines = input.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < rawLines.length; i++) {
    const noComment = stripComment(rawLines[i]);
    if (!noComment.trim()) continue;
    const indentMatch = noComment.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1].length : 0;
    const text = noComment.slice(indent).trimEnd();
    if (text === '---' || text === '...') continue;
    lines.push({ indent, text, lineNo: i + 1 });
  }
  return lines;
}

function parseBlock(lines: Line[], startIdx: number, minIndent: number): { value: unknown; nextIdx: number } {
  if (startIdx >= lines.length) {
    return { value: null, nextIdx: startIdx };
  }
  const first = lines[startIdx];
  if (first.indent < minIndent) {
    return { value: null, nextIdx: startIdx };
  }

  if (first.text === '-' || first.text.startsWith('- ')) {
    return parseSequence(lines, startIdx, first.indent);
  }
  return parseMapping(lines, startIdx, first.indent);
}

function readBlockScalar(
  lines: Line[],
  startIdx: number,
  parentIndent: number,
  style: '>' | '|',
): { value: string; nextIdx: number } {
  const collected: string[] = [];
  let idx = startIdx;
  while (idx < lines.length && lines[idx].indent > parentIndent) {
    collected.push(lines[idx].text.trim());
    idx++;
  }
  const value = style === '>' ? collected.join(' ') : collected.join('\n');
  return { value, nextIdx: idx };
}

function parseSequence(lines: Line[], startIdx: number, seqIndent: number): { value: unknown[]; nextIdx: number } {
  const arr: unknown[] = [];
  let idx = startIdx;

  while (idx < lines.length) {
    const line = lines[idx];
    if (line.indent < seqIndent) break;
    if (line.indent > seqIndent) {
      throw new Error(`YAML syntax error: unexpected indentation on line ${line.lineNo}`);
    }
    if (line.text !== '-' && !line.text.startsWith('- ')) break;

    const afterDash = line.text.slice(1).trim();
    if (!afterDash) {
      idx++;
      if (idx < lines.length && lines[idx].indent > seqIndent) {
        const nested = parseBlock(lines, idx, lines[idx].indent);
        arr.push(nested.value);
        idx = nested.nextIdx;
      } else {
        arr.push(null);
      }
      continue;
    }

    const kv = splitKeyValue(afterDash);
    if (kv) {
      const obj: Record<string, unknown> = {};
      const itemIndent = line.indent + 2;
      if (kv.rest === '>' || kv.rest === '|') {
        const block = readBlockScalar(lines, idx + 1, itemIndent, kv.rest);
        obj[kv.key] = block.value;
        idx = block.nextIdx;
      } else if (kv.rest !== '') {
        obj[kv.key] = parseScalar(kv.rest);
        idx++;
      } else {
        idx++;
        if (idx < lines.length && lines[idx].indent > itemIndent) {
          const nested = parseBlock(lines, idx, lines[idx].indent);
          obj[kv.key] = nested.value;
          idx = nested.nextIdx;
        } else {
          obj[kv.key] = null;
        }
      }

      if (idx < lines.length && lines[idx].indent >= itemIndent) {
        const restMap = parseMapping(lines, idx, lines[idx].indent);
        Object.assign(obj, restMap.value);
        idx = restMap.nextIdx;
      }
      arr.push(obj);
    } else {
      arr.push(parseScalar(afterDash));
      idx++;
    }
  }

  return { value: arr, nextIdx: idx };
}

function parseMapping(
  lines: Line[],
  startIdx: number,
  mapIndent: number,
): { value: Record<string, unknown>; nextIdx: number } {
  const obj: Record<string, unknown> = {};
  let idx = startIdx;

  while (idx < lines.length) {
    const line = lines[idx];
    if (line.indent < mapIndent) break;
    if (line.indent > mapIndent) {
      throw new Error(`YAML syntax error: unexpected indentation on line ${line.lineNo}`);
    }
    if (line.text === '-' || line.text.startsWith('- ')) break;

    const kv = splitKeyValue(line.text);
    if (!kv) {
      throw new Error(`YAML syntax error: expected "key: value" on line ${line.lineNo}`);
    }

    if (kv.rest === '>' || kv.rest === '|') {
      const block = readBlockScalar(lines, idx + 1, mapIndent, kv.rest);
      obj[kv.key] = block.value;
      idx = block.nextIdx;
    } else if (kv.rest !== '') {
      obj[kv.key] = parseScalar(kv.rest);
      idx++;
    } else {
      idx++;
      if (idx < lines.length && lines[idx].indent > mapIndent) {
        const nested = parseBlock(lines, idx, lines[idx].indent);
        obj[kv.key] = nested.value;
        idx = nested.nextIdx;
      } else {
        obj[kv.key] = null;
      }
    }
  }

  return { value: obj, nextIdx: idx };
}

export function parseSimpleYaml(input: string): Record<string, unknown> {
  const lines = tokenize(input);
  if (lines.length === 0) return {};
  const result = parseBlock(lines, 0, 0);
  if (!result.value || typeof result.value !== 'object' || Array.isArray(result.value)) {
    throw new Error('YAML root must be a mapping (key: value)');
  }
  return result.value as Record<string, unknown>;
}
