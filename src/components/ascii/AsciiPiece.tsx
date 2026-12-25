import { useEffect, useRef } from "react";
import { mount } from "ascii.rest";
import type { Piece } from "ascii.rest";

// One animated ASCII piece (ascii.rest, MIT), in the site's ink unless given a
// colour from ART_COLORS. Decorative, so
// hidden from screen readers. The library only animates while the piece is on
// screen and holds a still frame under reduced motion; `play` additionally
// freezes pieces that are on screen but faded out, like an inactive panel.
// The only colours on the site besides Saturn. Muted, and never used for text.
export const ART_COLORS = { steel: "#9ab3c9", amber: "#d6a468", ice: "#a8bfe2" };

export function AsciiPiece({
  piece,
  play = true,
  color = "var(--text)",
  className = "",
}: {
  piece: Piece;
  play?: boolean;
  color?: string;
  className?: string;
}) {
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!ref.current || !play) return;
    return mount(ref.current, piece);
  }, [piece, play]);

  return (
    <pre
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none m-0 select-none whitespace-pre font-mono leading-[1.2] ${className}`}
      style={{ color, fontVariantLigatures: "none", letterSpacing: 0 }}
    />
  );
}
