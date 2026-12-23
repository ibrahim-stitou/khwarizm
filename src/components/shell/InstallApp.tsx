"use client";

import { Check, Download, Share, Smartphone } from "lucide-react";
import { useI18n } from "@/i18n";
import { promptInstall, useInstallState } from "@/lib/install";
import { Button } from "@/components/ui/button";

/** Header shortcut, only when the browser can install right now. */
export function InstallButton() {
  const { t } = useI18n();
  const state = useInstallState();
  if (state !== "prompt") return null;
  return (
    <button
      onClick={() => void promptInstall()}
      title={t.install.button}
      aria-label={t.install.button}
      className="flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs text-muted transition hover:text-fg"
    >
      <Download className="size-4" />
      <span className="hidden xl:inline">{t.install.short}</span>
    </button>
  );
}

/** Landing banner: how to get Khwarizm on the home screen, whatever the device. */
export function InstallCard() {
  const { t } = useI18n();
  const state = useInstallState();
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-panel p-5 sm:p-6">
      <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-active/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center gap-4 sm:flex-nowrap sm:gap-6">
        <div className="flex size-10 shrink-0 items-center justify-center self-start rounded-xl border bg-bg sm:size-12 sm:self-center">
          <Smartphone className="size-5 text-active sm:size-6" />
        </div>
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold">{t.install.title}</p>
          <p className="mt-1 text-sm text-pretty text-muted">{t.install.lead}</p>
          {state === "ios" && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-fg">
              <Share className="size-4 shrink-0" /> {t.install.ios}
            </p>
          )}
          {state === "none" && <p className="mt-2 text-xs text-muted">{t.install.other}</p>}
        </div>
        {state === "prompt" && (
          <Button variant="primary" onClick={() => void promptInstall()} className="w-full shrink-0 sm:w-auto">
            <Download /> {t.install.button}
          </Button>
        )}
        {state === "installed" && (
          <p className="flex shrink-0 items-center gap-1.5 text-sm text-success">
            <Check className="size-4" /> {t.install.installed}
          </p>
        )}
      </div>
    </div>
  );
}
