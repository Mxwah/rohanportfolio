import { useEffect, useRef } from "react";
import { mount } from "ascii.rest";
import type { Piece } from "ascii.rest";

// One animated ASCII piece (ascii.rest, MIT) in the site's ink. Decorative, so
// hidden from screen readers. The library only animates while the piece is on
// screen and holds a still frame under reduced motion; `play` additionally
// freezes pieces that are on screen but faded out, like an inactive panel.
export function AsciiPiece({
  piece,
  play = true,
  className = "",
}: {
  piece: Piece;
  play?: boolean;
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
      className={`pointer-events-none m-0 select-none whitespace-pre font-mono leading-[1.2] text-ink ${className}`}
      style={{ fontVariantLigatures: "none", letterSpacing: 0 }}
    />
  );
}
