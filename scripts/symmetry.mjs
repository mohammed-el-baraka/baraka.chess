/**
 * Board Symmetry & Canonical Position Deduplication Utilities
 *
 * Detects all 4 chessboard symmetries (dihedral color/file group):
 *   T0: Identity placement
 *   T1: Color-inversion + vertical rank flip (catches White <-> Black reversed puzzles)
 *   T2: Horizontal file mirror (a <-> h flip)
 *   T3: Color-inversion + vertical rank flip + horizontal file mirror
 */

export function expandFenPlacement(fen) {
  const placement = fen.trim().split(/\s+/)[0];
  const rawRanks = placement.split('/');
  if (rawRanks.length !== 8) {
    throw new Error(`Invalid FEN placement: ${placement}`);
  }
  return rawRanks.map((rank) => {
    let expanded = '';
    for (let i = 0; i < rank.length; i++) {
      const ch = rank[i];
      if (ch >= '1' && ch <= '8') {
        expanded += '1'.repeat(ch.charCodeAt(0) - 48);
      } else {
        expanded += ch;
      }
    }
    if (expanded.length !== 8) {
      throw new Error(`Invalid expanded FEN rank "${expanded}" from "${rank}"`);
    }
    return expanded;
  });
}

function swapPieceCase(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch >= 'a' && ch <= 'z') {
      out += ch.toUpperCase();
    } else if (ch >= 'A' && ch <= 'Z') {
      out += ch.toLowerCase();
    } else {
      out += ch;
    }
  }
  return out;
}

function reverseStr(str) {
  let out = '';
  for (let i = str.length - 1; i >= 0; i--) {
    out += str[i];
  }
  return out;
}

/**
 * Returns the 4 symmetry representations of a FEN's piece placement:
 *   t0: identity
 *   t1: color-swapped + rank-reversed ("reversed in Black or White")
 *   t2: horizontally file-mirrored (a <-> h)
 *   t3: color-swapped + rank-reversed + file-mirrored
 */
export function getSymmetryVariants(fen) {
  const rows = expandFenPlacement(fen);
  const t0 = rows.join('/');

  const colorFlippedRows = rows
    .slice()
    .reverse()
    .map((r) => swapPieceCase(r));
  const t1 = colorFlippedRows.join('/');

  const fileMirroredRows = rows.map((r) => reverseStr(r));
  const t2 = fileMirroredRows.join('/');

  const bothRows = colorFlippedRows.map((r) => reverseStr(r));
  const t3 = bothRows.join('/');

  return { t0, t1, t2, t3 };
}

/**
 * Returns true if the position itself possesses internal board symmetry
 * (horizontal mirror symmetry or White/Black rotational/mirror symmetry).
 */
export function hasInternalSymmetry(fen) {
  const { t0, t1, t2, t3 } = getSymmetryVariants(fen);
  return t0 === t1 || t0 === t2 || t0 === t3;
}

/**
 * Returns a canonical key invariant under color-reversal and horizontal mirroring.
 * Two positions that are color-flipped or file-mirrored versions of each other
 * produce the exact same canonicalBoardKey.
 */
export function canonicalBoardKey(fen) {
  const { t0, t1, t2, t3 } = getSymmetryVariants(fen);
  let min = t0;
  if (t1 < min) min = t1;
  if (t2 < min) min = t2;
  if (t3 < min) min = t3;
  return min;
}
