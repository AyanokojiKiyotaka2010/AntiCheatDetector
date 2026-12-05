import { Download } from "lucide-react";
import StatusPill from "@/components/analysis/StatusPill";
import { cn } from "@/lib/utils";

const TONE_TEXT = {
  elevated: "text-signal-flag",
  normal: "text-signal-clean",
  inconclusive: "text-signal-engine",
};

const DOWNLOAD_BUTTON =
  "inline-flex items-center gap-1.5 border border-signal-line px-2 py-1 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine";

export default function ReportCard({ subject, summary, detectors, onDownloadPdf, onDownloadJson }) {
  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-signal-line px-4 py-3">
        <div>
          <p className="label-xs">Analysis status</p>
          <h2 className={cn("mt-1.5 font-display text-base font-semibold tracking-tight", TONE_TEXT[summary.tone])}>
            {summary.status}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-signal-line bg-signal-elevated px-2 py-1 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">
            {subject}
          </span>
          {onDownloadPdf ? (
            <button type="button" onClick={onDownloadPdf} className={DOWNLOAD_BUTTON}>
              <Download className="h-3 w-3" />
              PDF
            </button>
          ) : null}
          {onDownloadJson ? (
            <button type="button" onClick={onDownloadJson} className={DOWNLOAD_BUTTON}>
              <Download className="h-3 w-3" />
              JSON
            </button>
          ) : null}
        </div>
      </div>

      <p className="px-4 py-3 text-[0.8rem] leading-relaxed text-signal-label">{summary.text}</p>

      <div className="divide-y divide-signal-line/60 border-t border-signal-line">
        {detectors.map((detector) => (
          <div key={detector.id} className="px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[0.8rem] font-medium text-signal-ink">{detector.name}</p>
                <p className="mt-1 font-mono text-[0.65rem] leading-relaxed text-signal-label">
                  {detector.headline}
                </p>
              </div>
              <StatusPill status={detector.status} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {detector.evidence.map((item) => (
                <span key={item.label} className="font-mono text-[0.6rem] text-signal-label">
                  {item.label} <span className="text-signal-ink">{item.value}</span>
                </span>
              ))}
            </div>
            <p className="mt-2 font-mono text-[0.58rem] leading-relaxed text-signal-label/70">
              {detector.caveat}
            </p>
          </div>
        ))}
      </div>

      <p className="border-t border-signal-line px-4 py-3 font-mono text-[0.58rem] leading-relaxed text-signal-label">
        Signals only. No cheating determination is made, and a cluster or an elevated detector is a
        research lead rather than a finding.
      </p>
    </div>
  );
}