"use client";

import { Check, Download, Share } from "lucide-react";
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

/** Landing card: how to get Khwarizm on the home screen, whatever the device. */
export function InstallCard() {
  const { t } = useI18n();
  const state = useInstallState();
  return (
    <div className="flex max-w-xl flex-col items-center gap-2 rounded-xl border bg-panel px-4 py-3 text-center">
      <p className="text-sm font-medium text-fg">{t.install.title}</p>
      <p className="text-xs">{t.install.lead}</p>
      {state === "prompt" && (
        <Button size="sm" onClick={() => void promptInstall()}>
          <Download /> {t.install.button}
        </Button>
      )}
      {state === "ios" && (
        <p className="flex items-center gap-1.5 text-xs text-fg">
          <Share className="size-3.5 shrink-0" /> {t.install.ios}
        </p>
      )}
      {state === "installed" && (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <Check className="size-3.5" /> {t.install.installed}
        </p>
      )}
      {state === "none" && <p className="text-xs">{t.install.other}</p>}
    </div>
  );
}
