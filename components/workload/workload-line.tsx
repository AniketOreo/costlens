import type { ReactNode } from "react";
import type { WorkloadLine } from "@/lib/contracts";
import { formatPrice } from "@/lib/format";
import { MODELS } from "@/lib/pricing/models";
import { PROVIDER_NAMES } from "@/lib/pricing/sources";
import type { CatalogModel, Provider } from "@/lib/pricing/types";
import {
  asksAboutBatching,
  asksAboutCaching,
  parseShare,
  type LineDraft,
  type LineErrors,
} from "@/lib/workload/draft";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/workload/labels";
import { CheckField, ChoiceField, NumberField, SelectField } from "./fields";
import { RequestBar } from "./request-bar";

export const fieldId = (lineId: number, field: keyof WorkloadLine) => `workload-${lineId}-${field}`;
export const headingId = (lineId: number) => `workload-${lineId}`;

const longDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

function priceNote(model?: CatalogModel): ReactNode {
  if (!model) return "Not listed? Pick the closest one.";
  return (
    <>
      <a className="underline underline-offset-2" href={model.sourceUrl} target="_blank" rel="noreferrer">
        {formatPrice(model.bands[0].input)} input, {formatPrice(model.bands[0].output)} output
      </a>{" "}
      per 1M tokens.
      {model.retiresOn && ` Shuts down on ${longDate.format(new Date(model.retiresOn))}.`}
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-4 border-t border-ledger-line py-7 lg:grid-cols-[13rem_1fr] lg:gap-8">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div>{children}</div>
    </div>
  );
}

export function WorkloadLineFields({
  line,
  position,
  errors,
  onChange,
  onRemove,
}: {
  line: LineDraft;
  position: number;
  errors: LineErrors;
  onChange: (changes: Partial<LineDraft>) => void;
  /** Absent when this is the only workload. */
  onRemove?: () => void;
}) {
  const model = MODELS.find((candidate) => candidate.id === line.modelId);
  const field = (name: keyof WorkloadLine) => ({ id: fieldId(line.id, name), error: errors[name] });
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
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 cursor-pointer py-2 font-medium underline underline-offset-4 hover:decoration-2"
          >
            Remove<span className="sr-only"> workload {position}</span>
          </button>
        )}
      </div>

      <Group title="What it does">
        <div className="grid gap-5 sm:grid-cols-2">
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
                  <option key={option.id} value={option.id}>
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
        <div className="grid gap-5 sm:grid-cols-3">
          <NumberField
            {...field("requestsPerMonth")}
            label="Requests a month"
            hint="Every call to the model counts."
            value={line.requestsPerMonth}
            onChange={(requestsPerMonth) => onChange({ requestsPerMonth })}
          />
          <NumberField
            {...field("avgInputTokens")}
            label="Input tokens each"
            hint="The whole prompt: instructions, history and documents."
            value={line.avgInputTokens}
            onChange={(avgInputTokens) => onChange({ avgInputTokens })}
          />
          <NumberField
            {...field("avgOutputTokens")}
            label="Output tokens each"
            hint="The response. 750 English words is about 1,000 tokens."
            value={line.avgOutputTokens}
            onChange={(avgOutputTokens) => onChange({ avgOutputTokens })}
          />
        </div>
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
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField
            {...field("repeatedPrefixShare")}
            label="Input that repeats every time"
            unit="%"
            hint="Such as a system prompt or shared documents at the start. Leave it blank if you’re not sure."
            value={line.repeatedPrefixShare}
            onChange={(repeatedPrefixShare) => onChange({ repeatedPrefixShare })}
          />
          <NumberField
            {...field("delayTolerantShare")}
            label="Requests that can wait up to 24 hours"
            unit="%"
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
    </section>
  );
}
