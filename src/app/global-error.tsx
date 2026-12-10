"use client";

import { useEffect } from "react";
import "@/app/globals.css";

/**
 * Last-resort page when a root layout itself fails. It replaces the whole
 * document and can't tell which language tree failed, so it speaks both.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="grid min-h-screen place-items-center bg-canvas p-6 text-center font-sans text-ink antialiased">
        <title>Something went wrong — WeatherNow</title>
        <main className="max-w-md space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
          <p className="text-sm leading-6 text-ink-2">This page couldn&apos;t be displayed. Please try again in a moment.</p>
          <p lang="cs" className="text-sm leading-6 text-ink-2">
            Něco se pokazilo a stránku se nepodařilo zobrazit. Zkuste to prosím za chvíli znovu.
          </p>
          <p className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => retry()}
              className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-strong"
            >
              Try again · Zkusit znovu
            </button>
            {/* A full page load on purpose: the client router may be what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="inline-flex h-11 items-center rounded-xl border border-line bg-surface px-5 text-sm font-semibold hover:bg-subtle">
              WeatherNow
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
