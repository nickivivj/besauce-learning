import { PartOfSpeech } from '../types';

export interface ParsedBulkWord {
  lineNumber: number;
  english: string;
  vietnamese: string;
  partOfSpeech: PartOfSpeech;
  example: string;
  valid: boolean;
  raw: string;
}

const VALID_POS: Record<string, PartOfSpeech> = {
  n: 'noun',
  noun: 'noun',
  'danh từ': 'noun',
  v: 'verb',
  verb: 'verb',
  'động từ': 'verb',
  adj: 'adj',
  adjective: 'adj',
  'tính từ': 'adj',
  adv: 'adv',
  adverb: 'adv',
  'trạng từ': 'adv',
  phrase: 'phrase',
  idiom: 'phrase',
  'cụm từ': 'phrase',
};

function normalizePOS(raw?: string): PartOfSpeech {
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase().replace(/[().]/g, '');
  return VALID_POS[cleaned] ?? '';
}

export function parseBulkText(
  text: string,
  delimiterMode: 'auto' | 'tab' | 'dash' | 'colon' | 'equals' = 'auto'
): ParsedBulkWord[] {
  const lines = text.split(/\r?\n/);
  const results: ParsedBulkWord[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    let parts: string[] = [];

    if (delimiterMode === 'tab' || (delimiterMode === 'auto' && trimmed.includes('\t'))) {
      parts = trimmed.split('\t');
    } else if (delimiterMode === 'dash' || (delimiterMode === 'auto' && /\s+[-–—]\s+/.test(trimmed))) {
      parts = trimmed.split(/\s+[-–—]\s+/);
    } else if (delimiterMode === 'colon' || (delimiterMode === 'auto' && /\s*:\s+/.test(trimmed))) {
      parts = trimmed.split(/\s*:\s+/);
    } else if (delimiterMode === 'equals' || (delimiterMode === 'auto' && /\s*=\s*/.test(trimmed))) {
      parts = trimmed.split(/\s*=\s*/);
    } else if (delimiterMode === 'auto' && trimmed.includes(' -')) {
      parts = trimmed.split(/\s*-\s*/);
    } else if (delimiterMode === 'auto' && trimmed.includes(':')) {
      parts = trimmed.split(/\s*:\s*/);
    } else if (delimiterMode === 'auto' && trimmed.includes(';')) {
      parts = trimmed.split(/\s*;\s*/);
    }

    const cleanedParts = parts.map((p) => p.trim()).filter((p) => p.length > 0);
    let english = cleanedParts[0] ?? '';
    let vietnamese = cleanedParts[1] ?? '';
    let partOfSpeech: PartOfSpeech = '';
    let example = '';

    // Check if English contains POS in parentheses e.g. "apple (n)"
    const posMatch = english.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (posMatch) {
      const maybePos = normalizePOS(posMatch[2]);
      if (maybePos) {
        english = posMatch[1].trim();
        partOfSpeech = maybePos;
      }
    }

    if (cleanedParts.length >= 3) {
      const thirdAsPos = normalizePOS(cleanedParts[2]);
      if (thirdAsPos) {
        partOfSpeech = thirdAsPos;
        example = cleanedParts[3] ?? '';
      } else {
        example = cleanedParts.slice(2).join(' - ');
      }
    }

    results.push({
      lineNumber: idx + 1,
      english,
      vietnamese,
      partOfSpeech,
      example,
      valid: english.length > 0 && vietnamese.length > 0,
      raw: trimmed,
    });
  });

  return results;
}
