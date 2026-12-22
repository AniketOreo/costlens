import type { Catalog } from "./types";

/** The day every price had been checked by. Stored with each saved report, which shows it. */
export const pricesCheckedOn = ({ models }: Catalog): string => models.map((model) => model.checkedOn).sort()[0];
