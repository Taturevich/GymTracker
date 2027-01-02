import {
  CloudCheck,
  CloudOff,
  LoaderCircle,
  Smartphone,
  Download,
  Upload,
  RefreshCw,
  X,
  Clipboard,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Tip } from "./Tip";
import { backup, restore, enabled, sync, type Status } from "./storage";
import { tg } from "./data";
export function Sync({
  state,
  backVisible,
}: {
  state: Status;
  backVisible: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null);
  const [open, show] = useState(false),
    [message, report] = useState("");
  const [text, edit] = useState<string>();
  useEffect(() => {
    if (!open) return;
    ref.current?.showModal();
    const back = tg?.isVersionAtLeast?.("6.1") ? tg.BackButton : undefined;
    const close = () => show(false);
    back?.show();
    back?.onClick(close);
    return () => {
      back?.offClick(close);
      if (!backVisible) back?.hide();
    };
  }, [open, backVisible]);
  async function download() {
    try {
      const data = new File(
        [backup()],
        "GymTracker-" + new Date().toISOString().slice(0, 10) + ".json",
        { type: "application/json" },
      );
      if (navigator.canShare?.({ files: [data] })) {
        await navigator.share({ files: [data] });
        return;
      }
      const a = document.createElement("a");
      a.download = data.name;
      a.href = URL.createObjectURL(data);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch {
      report("Export cancelled");
    }
  }
  function load(data: string) {
    try {
      restore(data);
      report("Backup merged");
      edit(undefined);
    } catch {
      report("Import failed");
    }
  }
  return (
    <>
      <Tip
        aria-label={"Sync and backup · " + state}
        tip={"Telegram sync · " + state}
        className={
          "sync " +
          (state === "Synced"
            ? "ok"
            : state === "Syncing"
              ? "busy"
              : enabled
                ? "warn"
                : "")
        }
        onClick={() => {
          show(true);
          edit(undefined);
          report("");
        }}
      >
        {state === "Synced" ? (
          <CloudCheck />
        ) : state === "Syncing" ? (
          <LoaderCircle />
        ) : enabled ? (
          <CloudOff />
        ) : (
          <Smartphone />
        )}{" "}
        Sync
      </Tip>
      {open && (
        <dialog
          className="backups"
          ref={ref}
          aria-label="Sync and backup"
          onCancel={() => show(false)}
        >
          <div className="heading">
            <h2>Sync & backup</h2>
            <Tip
              aria-label="Close backup"
              tip="Close"
              onClick={() => show(false)}
            >
              <X />
            </Tip>
          </div>
          <section className="telegramSync">
            <div className="heading">
              <strong>Telegram sync</strong>
              <span role="status">{state}</span>
            </div>
            {enabled ? (
              <Tip
                aria-label="Sync now"
                tip="Sync now"
                disabled={state === "Syncing"}
                onClick={() => void sync()}
              >
                <RefreshCw /> Sync now
              </Tip>
            ) : (
              <small>
                {!tg?.initData
                  ? "Open the Mini App in Telegram"
                  : !tg.initDataUnsafe?.user?.id
                    ? "Reopen from the bot menu"
                    : "Update Telegram for cloud storage"}
              </small>
            )}
          </section>
          <button onClick={download}>
            <Download />
            Export JSON
          </button>
          <button onClick={() => file.current?.click()}>
            <Upload />
            Import JSON
          </button>
          <input
            hidden
            ref={file}
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const input = e.currentTarget,
                f = input.files?.[0];
              input.value = "";
              if (f)
                try {
                  load(await f.text());
                } catch {
                  report("Import failed");
                }
            }}
          />
          <button
            onClick={() => {
              try {
                edit(backup());
                report("");
              } catch {
                report("Export failed");
              }
            }}
          >
            <Clipboard />
            Copy or paste
          </button>
          {text !== undefined && (
            <>
              <textarea
                aria-label="Backup JSON"
                value={text}
                onFocus={(e) => e.target.select()}
                onChange={(e) => edit(e.target.value)}
              />
              <button className="primary" onClick={() => load(text)}>
                Merge JSON
              </button>
            </>
          )}
          {message && <p role="status">{message}</p>}
        </dialog>
      )}
    </>
  );
}
