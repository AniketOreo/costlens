import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { CurrencyPicker } from "@/components/currency/currency-picker";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

const description =
  "Describe your LLM workload and see which cheaper models, caching and batch discounts fit it, with a source for every price.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "CostLens: see what your LLM bill should be", template: "%s | CostLens" },
  description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only bg-marker px-4 py-3 font-semibold focus:not-sr-only focus:absolute focus:z-10"
        >
          Skip to content
        </a>
        <header className="bg-ledger">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
            <Link href="/" className="text-lg font-bold min-[22.5rem]:text-xl [font-stretch:118%]">
              CostLens
            </Link>
            <div className="flex items-center gap-3 sm:gap-6">
              <Link href="/calculator" className="py-2 font-medium underline underline-offset-4">
                Calculator
              </Link>
              <CurrencyPicker />
            </div>
          </div>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="border-t border-ledger-line">
          <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-ink-soft sm:px-8">
            A free tool from Meterline, a fictional company created for a hiring assignment.
          </p>
        </footer>
      </body>
    </html>
  );
}
