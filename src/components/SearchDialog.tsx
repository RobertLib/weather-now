"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/i18n/client";
import SearchBar from "./SearchBar";

/**
 * The header's search: a field-like trigger that opens a command palette.
 * "/" or Cmd/Ctrl+K opens it from anywhere on the page.
 */
export default function SearchDialog() {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const show = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setOpen(true);
  }, []);

  const close = useCallback(() => dialogRef.current?.close(), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT" || target?.isContentEditable;
      const shortcut = (event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey);
      if (shortcut || (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey)) {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [show]);

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-label={t.search.open}
        className="group flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-2.5 text-sm text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 sm:w-56 sm:px-3 lg:w-64"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden flex-1 truncate text-left sm:block">{t.search.placeholder}</span>
        <kbd className="hidden rounded-md border border-line bg-subtle px-1.5 font-sans text-[11px] leading-5 font-medium text-ink-3 sm:block pointer-coarse:hidden">
          /
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label={t.search.aria}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // A click on the backdrop lands on the <dialog> itself.
          if (event.target === dialogRef.current) close();
        }}
        className="mx-auto mt-[min(12vh,7rem)] w-[min(40rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-2xl border border-line bg-raised p-0 text-ink elev-2"
      >
        {/* Mounted only while open, so every visit starts with an empty box. */}
        {open && (
          <div className="animate-pop">
            <SearchBar variant="palette" autoFocus onDone={close} onCancel={close} />
          </div>
        )}
      </dialog>
    </>
  );
}
