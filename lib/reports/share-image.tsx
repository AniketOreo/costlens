import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { formatMoney } from "@/lib/currency/convert";
import type { CostReport } from "@/lib/engine/types";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

const INK = "#10312b";
const LEDGER = "#d9eadb";
const MARKER = "#ffe14a";
const PADDING = 72;
const BAR_WIDTH = SHARE_IMAGE_SIZE.width - 2 * PADDING;

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

/** Fits one line across the image. The bold cut averages about 0.66 of its size per character. */
const fitted = (text: string, largest: number) => Math.min(largest, Math.floor(BAR_WIDTH / (text.length * 0.66)));

const usd = (amount: number) => formatMoney(amount, "USD");

/** The renderer knows only inline styles and flex boxes, and nothing of the site's stylesheet. */
async function render(content: React.ReactElement): Promise<ArrayBuffer> {
  const [bold, medium] = await Promise.all([font("archivo-expanded-bold.ttf"), font("archivo-medium.ttf")]);
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: PADDING,
          background: LEDGER,
          color: INK,
          fontFamily: "Archivo",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", fontFamily: "Archivo Expanded", fontWeight: 700, fontSize: 36 }}>CostLens</div>
        {content}
      </div>
    ),
    {
      ...SHARE_IMAGE_SIZE,
      fonts: [
        { name: "Archivo Expanded", data: bold, weight: 700, style: "normal" },
        { name: "Archivo", data: medium, weight: 500, style: "normal" },
      ],
    },
  ).arrayBuffer();
}

const display = { fontFamily: "Archivo Expanded", fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.05 };

export function reportImage(report: CostReport): Promise<ArrayBuffer> {
  const today = `${usd(report.monthlyCostToday)} a month`;
  if (report.verdict === "already_efficient") {
    return render(
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 88, ...display }}>This LLM setup is already efficient</div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 40 }}>{`${today}, with no change worth making`}</div>
      </div>,
    );
  }
  const saving = `${usd(report.saving)} a month`;
  const left = Math.max(report.monthlyCostAfter / report.monthlyCostToday, 0);
  return render(
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: 52, ...display }}>This LLM bill could drop by</div>
      <div style={{ display: "flex", marginTop: 20 }}>
        <div style={{ display: "flex", padding: "8px 24px 14px", marginLeft: -24, background: MARKER, fontSize: fitted(saving, 128), ...display }}>
          {saving}
        </div>
      </div>
      <div style={{ display: "flex", marginTop: 64, height: 56, width: BAR_WIDTH, border: `3px solid ${INK}` }}>
        <div style={{ display: "flex", width: `${left * 100}%`, background: INK }} />
        <div style={{ display: "flex", flexGrow: 1, background: MARKER }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, fontSize: 34 }}>
        <div style={{ display: "flex" }}>{`${usd(report.monthlyCostAfter)} after the changes`}</div>
        <div style={{ display: "flex" }}>{`${usd(report.monthlyCostToday)} today`}</div>
      </div>
    </div>,
  );
}

export function siteImage(): Promise<ArrayBuffer> {
  return render(
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: 96, maxWidth: 1000, ...display }}>See what your LLM bill should be</div>
      <div style={{ display: "flex", marginTop: 36, fontSize: 38, maxWidth: 940, lineHeight: 1.3 }}>
        Cheaper models, caching and batch discounts that fit your workload, with a source for every price.
      </div>
    </div>,
  );
}

export const imageResponse = (png: ArrayBuffer) =>
  new Response(png, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400, s-maxage=31536000" },
  });
