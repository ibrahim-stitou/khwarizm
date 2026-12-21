"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { useI18n } from "@/i18n";
import { parseProgress, serializeProgress } from "@/lib/progressFile";
import { useProgress } from "@/store/progress";
import { Button } from "@/components/ui/button";

export function exportProgress() {
  const { completed, practice, predictions } = useProgress.getState();
  const blob = new Blob([serializeProgress({ completed, practice, predictions })], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `structuraflow-progress-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export / import buttons, with a short explanation of where progress lives. */
export function ProgressTransfer() {
  const { t } = useI18n();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const data = f.size < 512_000 ? parseProgress(await f.text()) : null;
    if (!data) {
      setMessage({ ok: false, text: t.transfer.invalid });
      return;
    }
    useProgress.getState().absorb(data);
    setMessage({ ok: true, text: t.transfer.imported(Object.keys(useProgress.getState().completed).length) });
  };

  return (
    <div className="mt-8 rounded-xl border border-dashed p-4 text-sm">
      <p className="text-muted">{t.transfer.note}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={exportProgress}>
          <Download />
          {t.transfer.export}
        </Button>
        <Button variant="outline" size="sm" onClick={() => file.current?.click()}>
          <Upload />
          {t.transfer.import}
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {message && (
        <p role="status" className={message.ok ? "mt-2 text-success" : "mt-2 text-danger"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
