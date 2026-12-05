// A representative middlegame used by the 3D board object. It is decoration for
// the theme preview, not data from the library.
export const BOARD_FEN = "rnbqk2r/ppp2ppp/2n2n2/2b1p1B1/2B1P3/2N2N2/PPPP1PPP/R2QK2R";

export function parseFen(fen) {
  const pieces = [];
  fen.split("/").forEach((row, rank) => {
    let file = 0;
    for (const char of row) {
      if (char >= "1" && char <= "8") {
        file += Number(char);
        continue;
      }
      if (/[prnbqkPRNBQK]/.test(char)) {
        pieces.push({ id: `${file}-${rank}`, file, rank, code: char });
      }
      file += 1;
    }
  });
  return pieces;
}