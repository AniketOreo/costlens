import Link from "next/link";
import { LiveBill } from "@/components/landing/live-bill";

const STEPS = [
  {
    title: "Describe your workload",
    body: "Write it in your own words or fill in the form: the model, the volume and what the task is.",
  },
  {
    title: "Check the details",
    body: "Anything we had to infer is marked. You correct it before a single cost is calculated.",
  },
  {
    title: "Compare your options",
    body: "See the models that meet your quality bar, what each change saves and why.",
  },
];

export default function Home() {
  return (
    <>
      <section className="bg-ledger">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-10 pb-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:pt-16 lg:pb-24">
          <div>
            <h1 className="display text-5xl sm:text-6xl">See what your LLM bill should be.</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed">
              Describe your workload. Get the cheaper models, caching and batch discounts that fit it, with
              the maths and the source behind every price.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Link
                href="/calculator"
                className="inline-block bg-ink px-6 py-4 text-lg font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft"
              >
                Work out my savings
              </Link>
              <Link href="/report/example" className="py-2 font-medium underline underline-offset-4 hover:decoration-2">
                See an example report
              </Link>
            </div>
            <p className="mt-4 text-ink-soft">Free, with no login. You see the results before we ask for an email.</p>
          </div>
          <LiveBill />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="display text-3xl sm:text-4xl">How it works</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <h3 className="text-xl font-semibold">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-2 max-w-prose leading-relaxed text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-14 max-w-2xl text-xl leading-relaxed text-pretty">
          If your setup is already efficient, we’ll tell you so. Prices cover OpenAI, Anthropic, Google,
          Mistral, DeepSeek and open-weight models on Together AI.
        </p>
      </section>
    </>
  );
}
