"use client";

import { useId, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { findTerms, GLOSSARY, type TermKey } from "@/lib/results/glossary";

/**
 * An underlined word that opens a short explanation. It uses the browser's own popover,
 * so a tap, a click, Enter, Escape and a click outside all work with no script of ours.
 * The explanation lives at the end of the page, so it isn't part of the sentence when copied or read.
 */
export function Term({ name, children }: { name: TermKey; children: string }) {
  const id = useId();
  const anchor = `--term${id.replace(/[^a-z0-9]/gi, "")}`;
  const { title, text } = GLOSSARY[name];
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        style={{ anchorName: anchor } as CSSProperties}
        className="term"
      >
        {children}
      </button>
      {mounted &&
        createPortal(
          <div id={id} popover="auto" role="note" style={{ positionAnchor: anchor } as CSSProperties} className="term-note">
            <strong className="block">{title}</strong>
            {text}
          </div>,
          document.body,
        )}
    </>
  );
}

const noSubscribe = () => () => {};

/** Plain text, with the first use of each known term underlined. */
export function Glossed({ text, only }: { text: string; only?: TermKey[] }) {
  return findTerms(text, only).map((piece, index) =>
    typeof piece === "string" ? (
      piece
    ) : (
      <Term key={index} name={piece.key}>
        {piece.text}
      </Term>
    ),
  );
}
