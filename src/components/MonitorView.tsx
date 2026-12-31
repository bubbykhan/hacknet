import { Activity, Brain, Gauge, KeyRound, Play, Radar, Square, Zap } from 'lucide-react';
import {
  AccessPoint,
  CaptureMode,
  CrackJobState,
  HealthCheckResult,
  LogEntry,
  WordlistState,
} from '../types/hacknet';

interface MonitorViewProps {
  target: AccessPoint | null;
  captureMode: CaptureMode;
  onCaptureModeChange: (mode: CaptureMode) => void;
  job: CrackJobState;
  wordlist: WordlistState;
  health: HealthCheckResult;
  logs: LogEntry[];
  onCheckHealth: () => void;
  onGoToScanner: () => void;
  onViewResult: () => void;
  onSelectPhase: (phase: 1 | 2) => void;
  onOpenFrames: () => void;
}

export function MonitorView({
  target,
  captureMode,
  onCaptureModeChange,
  job,
  wordlist,
  health,
  logs,
  onCheckHealth,
  onGoToScanner,
  onViewResult,
  onSelectPhase,
  onOpenFrames,
}: MonitorViewProps) {
  const isEapol = captureMode === 'eapol';
  const eapolCount = target?.eapolCount ?? 0;

  const badgeText = !target
    ? 'No Target'
    : isEapol
    ? target.eapolCount !== null
      ? `EAPOL ${target.eapolCount}/4`
      : 'EAPOL —'
    : target.pmkidReady
    ? 'PMKID Ready'
    : 'PMKID Wait';

  const progressPct =
    job.tested !== null && job.total !== null && job.total > 0
      ? Math.min(100, Math.round((job.tested / job.total) * 100))
      : null;

  const toneClass = (tone: LogEntry['tone']) => {
    switch (tone) {
      case 'primary':
        return 'text-dark-primary';
      case 'success':
        return 'text-success';
      case 'secondary':
        return 'text-dark-secondary';
      case 'error':
        return 'text-dark-error';
      default:
        return 'text-dark-on-surface-variant';
    }
  };

  return (
    <main className="relative z-10 flex-1 px-page-margin pt-gutter-md pb-24 flex flex-col gap-gutter-sm">
      {/* Target Recon Card (or honest empty state) */}
      <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-md">
        {target ? (
          <>
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <h1 className="font-headline text-headline-md text-dark-on-surface truncate">
                    {target.ssid || '(Hidden SSID)'}
                  </h1>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 bg-dark-surface-variant text-dark-on-surface-variant rounded-sm shrink-0">
                    <span className="font-label text-label-sm">{target.security}</span>
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
                  {target.bssid} · Ch {target.channel} · {target.rssi} dBm
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenFrames}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface-variant rounded-sm shrink-0 cursor-pointer hover:bg-dark-surface-container-low transition-colors duration-100"
              >
                <span className="font-label text-label-sm tabular-nums whitespace-nowrap">
                  {badgeText}
                </span>
              </button>
            </header>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="inline-flex items-center gap-gutter-xs" role="group" aria-label="Capture mode">
                  <button
                    type="button"
                    onClick={() => onCaptureModeChange('eapol')}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-100 whitespace-nowrap ${
                      isEapol
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    4-Way EAPOL
                  </button>
                  <button
                    type="button"
                    onClick={() => onCaptureModeChange('pmkid')}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-100 whitespace-nowrap ${
                      !isEapol
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    PMKID
                  </button>
                </div>
                <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
                  {target.pcapFile ?? 'No capture file'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-gutter-xs mt-0.5">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = isEapol ? idx < eapolCount : target.pmkidReady;
                  return (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-sm transition-colors duration-200 ${
                        filled ? 'bg-success' : 'bg-dark-surface-container-high'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-md text-dark-on-surface">
                  No Live Target
                </h1>
                <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
                  No sample networks are loaded. Real-time Wi-Fi scan results require an authorized Android scanner bridge or reachable backend server.
                </p>
              </div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant rounded-sm shrink-0 font-label text-label-sm whitespace-nowrap">
                {badgeText}
              </span>
            </header>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={onGoToScanner}
                className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap"
              >
                <Radar className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Open Scanner</span>
              </button>
              <button
                type="button"
                onClick={onCheckHealth}
                disabled={health.status === 'checking'}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface rounded font-label text-label-lg hover:bg-dark-surface-container transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Activity className="w-4 h-4 shrink-0 text-dark-primary" aria-hidden="true" />
                <span>{health.status === 'checking' ? 'Checking' : 'Health Check'}</span>
              </button>
            </div>
          </div>
        )}

        <footer className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              disabled
              title="Live audit jobs are unavailable in the read-only web runtime"
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-outline-variant text-dark-outline rounded font-label text-label-lg opacity-65 cursor-not-allowed whitespace-nowrap"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Start Hybrid Crack</span>
            </button>

            <button
              type="button"
              disabled
              title="Active radio operations are unavailable in the read-only web runtime"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-outline-variant text-dark-outline rounded font-label text-label-lg opacity-65 cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Deauth</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-1.5 bg-dark-surface-container-low border border-dark-outline-variant text-dark-outline rounded font-label text-label-sm opacity-65 cursor-not-allowed whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Stop Job</span>
            </button>
            <button
              type="button"
              onClick={onViewResult}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-1.5 bg-dark-surface-container-low border border-dark-outline-variant text-dark-primary rounded font-label text-label-sm hover:bg-dark-surface-container transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>View Result</span>
            </button>
          </div>
        </footer>
      </article>

      {/* Live Speedometer & AI Confidence Grid (no simulated values) */}
      <section className="grid grid-cols-2 items-stretch gap-gutter-sm" aria-label="Cracking telemetry">
        <article className="h-full bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col justify-between gap-gutter-xs">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-sm text-dark-on-surface-variant uppercase">
              Hashcat Speed
            </h2>
            <Gauge className="w-4 h-4 text-dark-primary shrink-0" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
              {job.speedMh !== null ? `${job.speedMh.toFixed(1)} MH/s` : '—'}
            </p>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              {job.speedMh !== null ? (isEapol ? 'CUDA · -m 2500' : 'CUDA · -m 22000') : 'Awaiting live metric'}
            </span>
          </div>
        </article>

        <article className="h-full bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col justify-between gap-gutter-xs">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-sm text-dark-on-surface-variant uppercase">
              AI Confidence
            </h2>
            <Brain className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
              {wordlist.aiConfidence !== null ? `${wordlist.aiConfidence}%` : '—'}
            </p>
            <span className="font-body text-body-sm text-dark-on-surface-variant truncate">
              {wordlist.company || 'No target profile'}
            </span>
          </div>
        </article>
      </section>

      {/* Hybrid Cracking Phase Pipeline */}
      <section
        className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-md"
        aria-label="Hybrid cracking phases"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-dark-on-surface">Hybrid Pipeline</h2>
          <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-dark-surface-container text-dark-on-surface-variant rounded-sm whitespace-nowrap">
            {job.statusLabel}
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-gutter-xs bg-dark-surface-container-low p-gutter-xs rounded border border-dark-outline-variant"
          role="tablist"
          aria-label="Cracking phase details"
        >
          <button
            type="button"
            role="tab"
            aria-selected={job.phase === 1}
            onClick={() => onSelectPhase(1)}
            className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-100 whitespace-nowrap ${
              job.phase === 1
                ? 'bg-dark-surface-container-lowest text-dark-primary border border-dark-outline-variant'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            1. AI Wordlist
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={job.phase === 2}
            onClick={() => onSelectPhase(2)}
            className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-100 whitespace-nowrap ${
              job.phase === 2
                ? 'bg-dark-surface-container-lowest text-dark-primary border border-dark-outline-variant'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            2. AI Brute Force
          </button>
        </div>

        {job.phase === 1 ? (
          <div role="tabpanel" className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                Target profile
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant truncate">
                {wordlist.company ? `${wordlist.company} · ${wordlist.industry}` : 'None'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                Wordlist file
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
                {wordlist.filename ?? 'Not loaded'}
              </span>
            </div>
            <div className="w-full h-2 bg-dark-surface-container rounded-sm overflow-hidden">
              <div
                className="h-full bg-dark-primary rounded-sm transition-[width] duration-300 ease-out"
                style={{ width: `${progressPct ?? 0}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {job.tested !== null && job.total !== null
                  ? `${job.tested} / ${job.total} tested`
                  : '— / — tested'}
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {progressPct !== null ? `${progressPct}%` : '—'}
              </span>
            </div>
          </div>
        ) : (
          <div role="tabpanel" className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                Predicted mask
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {wordlist.maskPattern
                  ? `${wordlist.maskPattern}${wordlist.predictedLength ? ` (len ${wordlist.predictedLength})` : ''}`
                  : 'Unavailable'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                Hashcat mode
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                -a 3 (read-only)
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                Estimated keyspace
              </span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {wordlist.estimatedKeyspace ?? '—'}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Real Runtime Event Stream */}
      <section
        className="bg-dark-surface-container-low border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm"
        aria-label="Runtime event stream"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-label text-label-sm text-dark-on-surface-variant uppercase">
            Runtime Events
          </h2>
          <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
            GET /health
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs font-mono text-mono-sm tabular-nums">
          {logs.length > 0 ? (
            logs.map((entry) => (
              <p key={entry.id} className={`${toneClass(entry.tone)} break-words`}>
                [{entry.timestamp}] {entry.message}
              </p>
            ))
          ) : (
            <p className="text-dark-on-surface-variant">No runtime events recorded yet.</p>
          )}
        </div>
      </section>

      <p className="font-label text-label-sm text-dark-outline text-center pt-gutter-xs">
        Developed by Zubair Khan
      </p>
    </main>
  );
}
