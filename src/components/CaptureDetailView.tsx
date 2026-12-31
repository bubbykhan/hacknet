import { KeyRound } from 'lucide-react';
import { AccessPoint } from '../types/hacknet';

interface CaptureDetailViewProps {
  target: AccessPoint | null;
  onViewResult: () => void;
  onSetAsTarget: () => void;
  onBackToScanner: () => void;
}

export function CaptureDetailView({
  target,
  onViewResult,
  onSetAsTarget,
  onBackToScanner,
}: CaptureDetailViewProps) {
  return (
    <main className="relative z-10 flex-1 px-page-margin pt-gutter-md pb-24 flex flex-col gap-gutter-sm">
      {/* 4-Way Handshake Frames */}
      <section
        className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm"
        aria-label="4-way handshake frames"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-dark-on-surface">
            4-Way Handshake
          </h2>
          <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
            {target ? `Ch ${target.channel} · ${target.security}` : 'No target'}
          </span>
        </div>

        {target && target.frames.length > 0 ? (
          <div className="flex flex-col gap-gutter-xs">
            {target.frames.map((frame) => (
              <div
                key={frame.id}
                className="bg-dark-surface-container-low border border-dark-outline-variant rounded px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-mono-md text-dark-on-surface truncate">
                    {frame.label}
                  </span>
                  <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
                    {frame.direction}
                  </span>
                </div>
                <span
                  className={`font-mono text-mono-sm tabular-nums shrink-0 ${
                    frame.captured ? 'text-dark-primary' : 'text-dark-on-surface-variant'
                  }`}
                >
                  {frame.timestamp}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-md text-center">
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              No live EAPOL handshake frames have been captured.
            </p>
          </div>
        )}
      </section>

      {/* PacketAnalyzer High-Value Clients */}
      <section
        className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm"
        aria-label="Client stations"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-dark-on-surface">
            PacketAnalyzer Clients
          </h2>
          <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
            &gt; 10 pkts
          </span>
        </div>

        {target && target.clients.length > 0 ? (
          <div className="flex flex-col">
            {target.clients.map((client, index) => (
              <div
                key={client.mac}
                className={`flex items-center justify-between gap-gutter-sm py-gutter-xs ${
                  index < target.clients.length - 1
                    ? 'border-b border-dark-outline-variant'
                    : ''
                }`}
              >
                <span
                  className={`font-mono text-mono-sm tabular-nums ${
                    client.priority === 'High'
                      ? 'text-dark-on-surface'
                      : 'text-dark-on-surface-variant'
                  }`}
                >
                  {client.mac}
                </span>
                <span
                  className={`font-mono text-mono-sm tabular-nums shrink-0 ${
                    client.priority === 'High'
                      ? 'text-dark-primary'
                      : 'text-dark-on-surface-variant'
                  }`}
                >
                  {client.packets} pkts · {client.priority}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-md text-center">
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              No client stations observed for this target.
            </p>
          </div>
        )}
      </section>

      {/* Action Footer */}
      <button
        type="button"
        onClick={onViewResult}
        className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-100 ease-out cursor-pointer"
      >
        <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>View Crack Result</span>
      </button>

      {target ? (
        <button
          type="button"
          onClick={onSetAsTarget}
          className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant rounded font-label text-label-lg hover:bg-dark-surface-container-low transition-colors duration-100 ease-out cursor-pointer"
        >
          Monitor {target.ssid || target.bssid}
        </button>
      ) : (
        <button
          type="button"
          onClick={onBackToScanner}
          className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant rounded font-label text-label-lg hover:bg-dark-surface-container-low transition-colors duration-100 ease-out cursor-pointer"
        >
          Back to Scanner
        </button>
      )}

      <p className="font-label text-label-sm text-dark-outline text-center pt-gutter-xs">
        Developed by Zubair Khan
      </p>
    </main>
  );
}
