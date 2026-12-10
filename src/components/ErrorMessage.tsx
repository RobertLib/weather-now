"use client";

import { AlertCircle, RotateCcw, X } from "lucide-react";
import { useI18n } from "@/i18n/client";

interface ErrorMessageProps {
  message: string;
  onClose: () => void;
  onRetry?: () => void;
}

export default function ErrorMessage({ message, onClose, onRetry }: ErrorMessageProps) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="animate-enter flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 dark:border-rose-500/25 dark:bg-rose-500/10"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
      <p className="flex-1 pt-0.5 text-sm text-rose-900 dark:text-rose-100">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t.common.retry}
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={t.common.dismiss}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-rose-700 transition-colors hover:bg-rose-500/10 dark:text-rose-300"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
