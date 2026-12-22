"use client";

import Image from "next/image";
import { useRef, useState } from "react";

/** The address and its copy button, joined. Copying falls back to selecting the text where the browser refuses. */
export function CopyLink({ url, autoFocus = false }: { url: string; autoFocus?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      input.current?.select();
      setState("selected");
    }
  }

  return (
    <div className="w-full max-w-xl">
      <div className="flex">
        <input
          ref={input}
          readOnly
          aria-label="Link to this report"
          value={url}
          onFocus={(event) => event.target.select()}
          className="min-h-12 min-w-0 flex-1 border border-r-0 border-ink bg-white px-3 text-base text-ellipsis focus-visible:z-10"
        />
        <button
          type="button"
          autoFocus={autoFocus}
          onClick={copy}
          className={`min-h-12 min-w-28 cursor-pointer border border-ink px-5 font-semibold transition-colors focus-visible:z-10 ${
            state === "copied" ? "bg-marker" : "bg-ink text-white hover:bg-ink/90 active:bg-ink-soft"
          }`}
        >
          {state === "copied" ? "Copied" : "Copy link"}
        </button>
      </div>
      <p role="status" className="text-sm not-empty:mt-2">
        {state === "selected" && "Your browser blocked copying. The link is selected, so copy it from there."}
        <span className="sr-only">{state === "copied" && "Link copied"}</span>
      </p>
    </div>
  );
}

/** The picture that appears when the link is pasted into a chat or a post. */
export function LinkPreview({ publicId }: { publicId: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className="draw max-w-sm">
      <Image
        unoptimized
        src={`/report/${publicId}/opengraph-image`}
        alt="CostLens, with today’s bill, the bill after the changes and the monthly saving"
        width={1200}
        height={630}
        onError={() => setFailed(true)}
        className="h-auto w-full border border-ink bg-white"
      />
      <figcaption className="mt-2 text-sm text-ink-soft">How the link looks when you paste it.</figcaption>
    </figure>
  );
}
