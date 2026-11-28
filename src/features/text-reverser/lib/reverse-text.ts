import { segmentGraphemes } from '../../word-counter/lib/segment';

export type ReversalMode = 'characters' | 'words' | 'word-order' | 'lines' | 'line-order';

// By grapheme, so emoji sequences, flags and combining accents stay intact.
function reverseString(text: string): string {
  return Array.from(segmentGraphemes(text), (part) => part.segment).reverse().join('');
}

function mapLines(text: string, change: (line: string) => string): string {
  return text.split('\n').map(change).join('\n');
}

export function applyReversal(text: string, mode: ReversalMode): string {
  switch (mode) {
    case 'characters':
      return reverseString(text);
    case 'words':
      return text.replace(/\S+/g, reverseString);
    case 'word-order':
      return mapLines(text, (line) => line.split(/(\s+)/).reverse().join(''));
    case 'lines':
      return mapLines(text, reverseString);
    case 'line-order': {
      // A final newline stays at the end instead of becoming an empty first line.
      const ending = text.endsWith('\n') ? '\n' : '';
      return text.slice(0, text.length - ending.length).split('\n').reverse().join('\n') + ending;
    }
  }
}
