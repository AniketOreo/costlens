/**
 * Google allows only its paid tier in apps offered to people in the European
 * Economic Area, Switzerland and the UK, so the free tier is switched off there
 * (decisions.md, D62). https://aistudio.google.com/docs/terms
 */
const PAID_TIER_ONLY = new Set(
  (
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE " + // EU
    "AX GF GP MQ MF RE YT " + // EU territories with a code of their own
    "IS LI NO CH GB"
  ).split(" "),
);

/** Vercel sets this header itself, so a visitor can't. It is absent on a developer's computer. */
export const isBlockedRegion = (request: Request) =>
  PAID_TIER_ONLY.has(request.headers.get("x-vercel-ip-country")?.toUpperCase() ?? "");
