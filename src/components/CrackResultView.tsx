import {
  Check,
  ClipboardList,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { AccessPoint, WordlistState } from '../types/hacknet';
import { copyToClipboard } from '../utils/storage';

interface CrackResultViewProps {
  target: AccessPoint | null;
  wordlist: WordlistState;
  speedMh: number | null;
  onNextTarget: () => void;
}

export function CrackResultView({
  target,
  wordlist,
  speedMh,
  onNextTarget,
}: CrackResultViewProps) {
  const [visible, setVisible] = useState(true);
  const [keyCopied, setKeyCopied] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);

  const recoveredKey = target?.recoveredKey ?? null;

  const handleCopyKey = async () => {
    if (!recoveredKey) return;
    await copyToClipboard(recoveredKey);
    setKeyCopied(true);
    window.setTimeout(() => setKeyCopied(false), 1500);
  };

  const handleCopyReport = async () => {
    if (!target || !recoveredKey) return;
    const report = `HACKNET Audit Report | SSID: ${target.ssid} | BSSID: ${target.bssid} | Key: ${recoveredKey} | Method: ${target.winningMethod ?? '—'} | Speed: ${speedMh !== null ? `${speedMh.toFixed(1)} MH/s` : '—'}`;
    await copyToClipboard(report);
    setReportCopied(true);
    window.setTimeout(() => setReportCopied(false), 1500);
  };

  const maskedKey = recoveredKey ? '•'.repeat(Math.max(8, recoveredKey.length)) : '';

  return (
    <main className="relative z-10 flex-1 px-page-margin pt-gutter-md pb-24 flex flex-col gap-gutter-sm">
      {/* Recovered Key Hero Card or Honest Empty State */}
      {target && recoveredKey ? (
        <article className="bg-dark-surface-container-lowest border border-success rounded-[10px] p-gutter-md flex flex-col gap-gutter-md">
          <header className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-label text-label-sm text-success uppercase">
                {target.security} Passphrase Found
              </span>
              <h2 className="font-headline text-headline-md text-dark-on-surface truncate">
                {target.ssid}
              </h2>
              <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {target.bssid} · Ch {target.channel}
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
          </header>

          <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-md flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-mono-lg text-dark-on-surface break-all tabular-nums">
              {visible ? recoveredKey : maskedKey}
            </span>
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Hide passphrase' : 'Show passphrase'}
              className="inline-flex items-center justify-center w-8 h-8 rounded border border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface hover:bg-dark-surface-container cursor-pointer shrink-0 transition-colors duration-100"
            >
              {visible ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <footer className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleCopyKey}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-100 ease-out cursor-pointer"
            >
              {keyCopied ? (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{keyCopied ? 'Copied' : 'Copy Passphrase'}</span>
            </button>
          </footer>
        </article>
      ) : (
        <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
          <KeyRound className="w-6 h-6 text-dark-outline" aria-hidden="true" />
          <h2 className="font-headline text-headline-md text-dark-on-surface">
            No Result Available
          </h2>
          <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
            Simulated keys and test results have been removed. No live recovery result has been received.
          </p>
        </article>
      )}

      {/* Execution Summary */}
      <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm">
        <h2 className="font-title text-title-md text-dark-on-surface">
          Execution Summary
        </h2>
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Winning method
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant">
              {target?.winningMethod ?? '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Wordlist source
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant truncate">
              {wordlist.filename ?? '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Average speed
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {speedMh !== null ? `${speedMh.toFixed(1)} MH/s` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Elapsed time
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {target?.elapsedTime ?? '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Capture file
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant">
              {target?.pcapFile ?? '—'}
            </span>
          </div>
        </div>
      </article>

      {/* Secondary Actions */}
      <div className="grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          disabled={!recoveredKey}
          onClick={handleCopyReport}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant rounded font-label text-label-lg hover:bg-dark-surface-container-low transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {reportCopied ? (
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{reportCopied ? 'Report Copied' : 'Copy Report'}</span>
        </button>

        <button
          type="button"
          onClick={onNextTarget}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant rounded font-label text-label-lg hover:bg-dark-surface-container-low transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap"
        >
          <Radar className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Scanner</span>
        </button>
      </div>

      <p className="font-label text-label-sm text-dark-outline text-center pt-gutter-xs">
        Developed by Zubair Khan
      </p>
    </main>
  );
}
