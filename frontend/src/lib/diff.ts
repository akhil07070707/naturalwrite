export type DiffOpType = 'equal' | 'add' | 'remove';

export interface DiffToken {
  type: DiffOpType;
  value: string;
}

export interface DiffHunk {
  id: string;
  type: 'unchanged' | 'change';
  originalTokens: string[];
  revisedTokens: string[];
  status: 'pending' | 'accepted' | 'rejected';
}

/**
 * Tokenizes text preserving whitespace so reconstructed output keeps spacing intact.
 */
function tokenizeWords(text: string): string[] {
  return text.match(/\S+|\s+/g) ?? [];
}

/**
 * Computes word-level LCS diff between original and revised text.
 */
export function computeWordDiff(original: string, revised: string): DiffToken[] {
  const a = tokenizeWords(original);
  const b = tokenizeWords(revised);

  const m = a.length;
  const n = b.length;

  // Guard for very large texts: fall back to line-level LCS if token count is huge
  if (m * n > 400000) {
    return computeLineDiff(original, revised);
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffToken[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'equal', value: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'remove', value: a[i] });
      i++;
    } else {
      result.push({ type: 'add', value: b[j] });
      j++;
    }
  }

  while (i < m) {
    result.push({ type: 'remove', value: a[i] });
    i++;
  }
  while (j < n) {
    result.push({ type: 'add', value: b[j] });
    j++;
  }

  return result;
}

function computeLineDiff(original: string, revised: string): DiffToken[] {
  const a = original.split(/(\n)/);
  const b = revised.split(/(\n)/);
  const tokens: DiffToken[] = [];
  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i++) {
    if (a[i] === b[i] && a[i] !== undefined) {
      tokens.push({ type: 'equal', value: a[i] });
    } else {
      if (a[i] !== undefined) tokens.push({ type: 'remove', value: a[i] });
      if (b[i] !== undefined) tokens.push({ type: 'add', value: b[i] });
    }
  }
  return tokens;
}

/**
 * Groups consecutive diff tokens into actionable hunks so users can accept or reject changes.
 */
export function buildDiffHunks(tokens: DiffToken[]): DiffHunk[] {
  const hunks: DiffHunk[] = [];
  let idx = 0;
  let hunkCounter = 0;

  while (idx < tokens.length) {
    if (tokens[idx].type === 'equal') {
      const equalVals: string[] = [];
      while (idx < tokens.length && tokens[idx].type === 'equal') {
        equalVals.push(tokens[idx].value);
        idx++;
      }
      hunks.push({
        id: `hunk-${hunkCounter++}`,
        type: 'unchanged',
        originalTokens: equalVals,
        revisedTokens: equalVals,
        status: 'accepted',
      });
    } else {
      const removed: string[] = [];
      const added: string[] = [];
      while (idx < tokens.length && tokens[idx].type !== 'equal') {
        if (tokens[idx].type === 'remove') removed.push(tokens[idx].value);
        if (tokens[idx].type === 'add') added.push(tokens[idx].value);
        idx++;
      }
      hunks.push({
        id: `hunk-${hunkCounter++}`,
        type: 'change',
        originalTokens: removed,
        revisedTokens: added,
        status: 'accepted',
      });
    }
  }

  return hunks;
}

export function reconstructFromHunks(hunks: DiffHunk[]): string {
  return hunks
    .map((h) => {
      if (h.type === 'unchanged') return h.originalTokens.join('');
      return h.status === 'rejected'
        ? h.originalTokens.join('')
        : h.revisedTokens.join('');
    })
    .join('')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
