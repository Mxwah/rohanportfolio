import { Link } from "react-router-dom";
import * as blackHole from "ascii.rest/pieces/black-hole";
import { ART_COLORS, AsciiPiece } from "../components/ascii/AsciiPiece";

// Any address the site doesn't have.
export function NotFound() {
  return (
    <div
      className="relative flex min-h-[100svh] flex-col items-center justify-center bg-bg px-6 text-center"
      style={{ zIndex: "var(--z-content)" as unknown as number }}
    >
      <AsciiPiece piece={blackHole} color={ART_COLORS.ice} className="text-[8px] sm:text-[13px]" />
      <h1 className="mt-10 text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.05] text-ink">Nothing here.</h1>
      <p className="mt-4 text-lg text-ink-2">This page doesn&apos;t exist, or it fell in.</p>
      <Link to="/" data-cursor className="mt-8 text-[14px] text-ink underline underline-offset-4">
        Back to the site
      </Link>
    </div>
  );
}
