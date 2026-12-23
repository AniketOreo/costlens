import type { ReactNode } from "react";
import type { WorkloadLine } from "@/lib/contracts";
import { useMoney } from "@/components/currency/currency-store";
import type { LineResult } from "@/lib/engine/types";
import { formatCount, formatDate, formatPrice } from "@/lib/format";
import { MODELS } from "@/lib/pricing/models";
import { PROVIDER_NAMES } from "@/lib/pricing/providers";
import type { CatalogModel, Provider } from "@/lib/pricing/types";
import {
  asksAboutBatching,
  asksAboutCaching,
  monthlyRequests,
  parseShare,
  type LineDraft,
  type LineErrors,
} from "@/lib/workload/draft";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/workload/labels";
import { CheckField, ChoiceField, NumberField, SelectField, ShareField } from "./fields";
import { RequestBar } from "./request-bar";
import { TokenCounter } from "./token-counter";

export const fieldId = (lineId: number, field: keyof WorkloadLine) => `workload-${lineId}-${field}`;
export const headingId = (lineId: number) => `workload-${lineId}`;

const textButton = "cursor-pointer py-2 font-medium underline underline-offset-4 hover:decoration-2";

function priceNote(model?: CatalogModel): ReactNode {
  if (!model) return "Not listed? Pick the closest one.";
  return (
    <>
      <a className="underline underline-offset-2" href={model.sourceUrl} target="_blank" rel="noreferrer">
        {formatPrice(model.bands[0].input)} input, {formatPrice(model.bands[0].output)} output
      </a>{" "}
      per 1M tokens, in US dollars.
      {model.retiresOn && ` Shuts down on ${formatDate(model.retiresOn)}.`}
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-ledger-line py-6">
      <h3 className="mb-4 text-lg font-semibold">{title}</h3>
      {children}
    </div>
  );
}

export function WorkloadLineFields({
  line,
  position,
  errors,
  result,
  folded,
  onFold,
  onChange,
  onRemove,
}: {
  line: LineDraft;
  position: number;
  errors: LineErrors;
  /** Absent until every answer is in. */
  result?: LineResult;
  folded: boolean;
  /** Absent when this is the only workload. */
  onFold?: () => void;
  onChange: (changes: Partial<LineDraft>) => void;
  /** Absent when this is the only workload. */
  onRemove?: () => void;
}) {
  const money = useMoney();
  const model = MODELS.find((candidate) => candidate.id === line.modelId);
  const field = (name: keyof WorkloadLine) => ({ id: fieldId(line.id, name), error: errors[name] });
  const daily = line.requestsPer === "day";
  const monthly = monthlyRequests(line);
  const askCaching = asksAboutCaching(model) && parseShare(line.repeatedPrefixShare) > 0;
  const askBatching = asksAboutBatching(model) && parseShare(line.delayTolerantShare) > 0;
  const summary = [line.taskType && TASK_LABELS[line.taskType], model?.name].filter(Boolean).join(" on ");

  return (
    <section aria-labelledby={headingId(line.id)} className="border-t-2 border-ink">
      <div className="flex items-baseline justify-between gap-4 py-5">
        <h2 id={headingId(line.id)} tabIndex={-1} className="scroll-mt-6 text-2xl font-bold [font-stretch:112%]">
          Workload {position}
          {summary && <span className="block text-base font-normal text-ink-soft [font-stretch:100%]">{summary}</span>}
        </h2>
        <div className="flex shrink-0 gap-5">
          {onFold && (
            <button type="button" aria-expanded={!folded} onClick={onFold} className={textButton}>
              {folded ? "Edit" : "Fold"}
              <span className="sr-only"> workload {position}</span>
            </button>
          )}
          {onRemove && (
            <button type="button" onClick={onRemove} className={textButton}>
              Remove<span className="sr-only"> workload {position}</span>
            </button>
          )}
        </div>
      </div>
      {folded && (
        <p className="pb-6">
          {result
            ? `${money(result.monthlyCostToday)} a month today, and it could be ${money(result.monthlyCostAfter)}.`
            : "Some answers are missing."}
        </p>
      )}
      {!folded && (
        <>

          <Group title="What it does">
            <div className="grid gap-5 @xl:grid-cols-2">
              <SelectField
                {...field("modelId")}
                label="Model you use today"
                hint={priceNote(model)}
                value={line.modelId}
                onChange={(modelId) => onChange({ modelId })}
              >
                <option value="">Choose a model</option>
                {(Object.keys(PROVIDER_NAMES) as Provider[]).map((provider) => (
                  <optgroup key={provider} label={PROVIDER_NAMES[provider]}>
                    {MODELS.filter((option) => option.provider === provider).map((option) => (
                      <option
                        key={option.id}
                        value={option.id}
                        data-note={`${formatPrice(option.bands[0].input)} in, ${formatPrice(option.bands[0].output)} out`}
                      >
                        {option.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </SelectField>
              <SelectField
                {...field("taskType")}
                label="Task"
                value={line.taskType}
                onChange={(taskType) => onChange({ taskType: taskType as LineDraft["taskType"] })}
              >
                <option value="">Choose a task</option>
                {Object.entries(TASK_LABELS).map(([task, label]) => (
                  <option key={task} value={task}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </div>
          </Group>

          <Group title="How much it runs">
            <div className="grid gap-5 @xl:grid-cols-3">
              <NumberField
                {...field("requestsPerMonth")}
                label={daily ? "Requests a day" : "Requests a month"}
                hint={
                  daily && monthly > 0
                    ? `Over 30 days, that is ${formatCount(monthly)} a month.`
                    : "Every call to the model counts."
                }
                presets={
                  daily
                    ? { "500": 500, "5k": 5000, "50k": 50_000 }
                    : { "10k": 10_000, "100k": 100_000, "1m": 1_000_000 }
                }
                value={line.requestsPerMonth}
                onChange={(requestsPerMonth) => onChange({ requestsPerMonth })}
              >
                <button
                  type="button"
                  onClick={() => onChange({ requestsPer: daily ? "month" : "day" })}
                  className="mt-1 min-h-11 cursor-pointer text-sm font-medium underline underline-offset-4 hover:decoration-2"
                >
                  {daily ? "Count per month instead" : "Count per day instead"}
                </button>
              </NumberField>
              <NumberField
                {...field("avgInputTokens")}
                label="Input tokens each"
                hint="The whole prompt: instructions, history and documents."
                presets={{ "500": 500, "3k": 3000, "20k": 20_000 }}
                value={line.avgInputTokens}
                onChange={(avgInputTokens) => onChange({ avgInputTokens })}
              />
              <NumberField
                {...field("avgOutputTokens")}
                label="Output tokens each"
                hint="The response. 750 English words is about 1,000 tokens."
                presets={{ "150": 150, "400": 400, "1.5k": 1500 }}
                value={line.avgOutputTokens}
                onChange={(avgOutputTokens) => onChange({ avgOutputTokens })}
              />
            </div>
            <TokenCounter id={`workload-${line.id}-counter`} onUse={onChange} />
          </Group>

          <Group title="Quality you need">
            <ChoiceField
              {...field("quality")}
              label="Quality you need"
              options={QUALITY_LABELS}
              value={line.quality}
              onChange={(quality) => onChange({ quality })}
            />
          </Group>

          <Group title="What could be discounted">
            <div className="grid gap-5 @xl:grid-cols-2">
              <ShareField
                {...field("repeatedPrefixShare")}
                label="Input that repeats every time"
                hint="Such as a system prompt or shared documents at the start. Leave it blank if you’re not sure."
                value={line.repeatedPrefixShare}
                onChange={(repeatedPrefixShare) => onChange({ repeatedPrefixShare })}
              />
              <ShareField
                {...field("delayTolerantShare")}
                label="Requests that can wait up to 24 hours"
                hint="Such as nightly jobs. Leave it blank if none can."
                value={line.delayTolerantShare}
                onChange={(delayTolerantShare) => onChange({ delayTolerantShare })}
              />
            </div>
            <RequestBar line={line} />
            {(askCaching || askBatching) && (
              <div className="mt-5">
                {askCaching && (
                  <CheckField
                    label="I already use prompt caching here"
                    checked={line.alreadyCaching}
                    onChange={(alreadyCaching) => onChange({ alreadyCaching })}
                  />
                )}
                {askBatching && (
                  <CheckField
                    label="I already send those delayed requests through a batch API"
                    checked={line.alreadyBatching}
                    onChange={(alreadyBatching) => onChange({ alreadyBatching })}
                  />
                )}
              </div>
            )}
          </Group>
        </>
      )}
    </section>
  );
}
