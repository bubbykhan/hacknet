import { ChevronRight, MapPin, RefreshCw, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { PermState } from '../hooks/usePermissions';
import { AccessPoint, HealthCheckResult } from '../types/hacknet';

type FilterMode = 'all' | 'WPA2' | 'WPA3' | 'high';

interface ScannerViewProps {
  accessPoints: AccessPoint[];
  selectedBssid: string | null;
  scanStatus: string;
  scanning: boolean;
  health: HealthCheckResult;
  locationPermission: PermState;
  requestingPermissions: boolean;
  onRequestPermissions: () => void;
  onRescan: () => void;
  onSelectForMonitor: (ap: AccessPoint) => void;
  onInspectFrames: (ap: AccessPoint) => void;
}

export function ScannerView({
  accessPoints,
  selectedBssid,
  scanStatus,
  scanning,
  health,
  locationPermission,
  requestingPermissions,
  onRequestPermissions,
  onRescan,
  onSelectForMonitor,
  onInspectFrames,
}: ScannerViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all');

  const filtered = accessPoints.filter((ap) => {
    if (filter === 'all') return true;
    if (filter === 'high') return ap.activity === 'high';
    return ap.security === filter;
  });

  const filters: Array<{ id: FilterMode; label: string }> = [
    { id: 'all', label: `All (${accessPoints.length})` },
    { id: 'WPA2', label: 'WPA2' },
    { id: 'WPA3', label: 'WPA3' },
    { id: 'high', label: 'High Activity' },
  ];

  return (
    <main className="relative z-10 flex-1 px-page-margin pt-gutter-md pb-24 flex flex-col gap-gutter-sm">
      {/* Scan Header & Refresh Action */}
      <section
        className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex items-center justify-between gap-gutter-sm"
        aria-label="Scanner controls"
      >
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-dark-on-surface">
              Nearby APs
            </h1>
            <span
              role="status"
              className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant rounded-full font-label text-label-sm tabular-nums"
            >
              {accessPoints.length}
            </span>
          </div>
          <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
            {scanStatus}
          </p>
        </div>

        <button
          type="button"
          onClick={onRescan}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary transition-colors duration-100 ease-out cursor-pointer shrink-0 disabled:opacity-70 whitespace-nowrap"
        >
          <RefreshCw
            className={`w-4 h-4 shrink-0 ${scanning ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{scanning ? 'Checking' : 'Rescan'}</span>
        </button>
      </section>

      {/* Filter Chips */}
      <div
        className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar py-gutter-xs"
        role="group"
        aria-label="Filter access points"
      >
        {filters.map((f) => {
          const isActive = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-100 ${
                isActive
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface-variant hover:bg-dark-surface-container-low'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* AP List or Honest Empty State */}
      <section className="flex flex-col gap-gutter-sm" aria-label="Detected access points">
        {filtered.map((ap) => {
          const isTarget = ap.bssid === selectedBssid;

          if (isTarget) {
            return (
              <article
                key={ap.bssid}
                className="bg-dark-surface-container-lowest border border-dark-primary rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm"
              >
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <h2 className="font-title text-title-md text-dark-on-surface truncate">
                        {ap.ssid || '(Hidden SSID)'}
                      </h2>
                      <span className="inline-flex items-center px-gutter-sm py-0.5 bg-dark-surface-variant text-dark-on-surface-variant rounded-sm font-label text-label-sm shrink-0">
                        {ap.security}
                      </span>
                    </div>
                    <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
                      {ap.bssid} · Ch {ap.channel} · {ap.rssi} dBm
                    </p>
                  </div>

                  <span
                    role="status"
                    className="inline-flex items-center px-gutter-sm py-gutter-xs bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface-variant rounded-sm shrink-0 font-label text-label-sm tabular-nums whitespace-nowrap"
                  >
                    {ap.eapolCount !== null ? `EAPOL ${ap.eapolCount}/4` : 'Live AP'}
                  </span>
                </header>

                <div className="flex items-center justify-between gap-gutter-sm bg-dark-surface-container-low rounded px-gutter-sm py-gutter-xs">
                  <span className="font-body text-body-sm text-dark-on-surface-variant truncate">
                    {ap.summaryText}
                  </span>
                  <span className="font-label text-label-sm text-dark-primary shrink-0">
                    Selected
                  </span>
                </div>

                <footer className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => onSelectForMonitor(ap)}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap"
                  >
                    Monitor
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectFrames(ap)}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface rounded font-label text-label-lg hover:bg-dark-surface-container transition-colors duration-100 ease-out cursor-pointer whitespace-nowrap"
                  >
                    Frames
                  </button>
                </footer>
              </article>
            );
          }

          return (
            <button
              key={ap.bssid}
              type="button"
              onClick={() => onInspectFrames(ap)}
              className="w-full text-left bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-dark-surface-container-low cursor-pointer transition-colors duration-100 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-dark-primary"
            >
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <h2 className="font-title text-title-md text-dark-on-surface truncate">
                    {ap.ssid || '(Hidden SSID)'}
                  </h2>
                  <span className="font-label text-label-sm px-gutter-sm py-0.5 bg-dark-surface-variant text-dark-on-surface-variant rounded-sm shrink-0">
                    {ap.security}
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
                  {ap.bssid} · Ch {ap.channel} · {ap.rssi} dBm
                </p>
                <span className="font-body text-body-sm text-dark-on-surface-variant truncate">
                  {ap.summaryText}
                </span>
              </div>
              <ChevronRight
                className="w-4 h-4 text-dark-on-surface-variant shrink-0"
                aria-hidden="true"
              />
            </button>
          );
        })}

        {accessPoints.length === 0 && (
          <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
            <WifiOff className="w-6 h-6 text-dark-outline" aria-hidden="true" />
            <h2 className="font-title text-title-md text-dark-on-surface">
              No Live Networks Available
            </h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
              Dummy and sample networks have been removed. Real-time Wi-Fi scan results require native Android location permission with Wi-Fi enabled, or a reachable read-only scan server.
            </p>
            {locationPermission === 'prompt' && (
              <button
                type="button"
                disabled={requestingPermissions}
                onClick={onRequestPermissions}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low border border-dark-primary text-dark-primary rounded font-label text-label-sm hover:bg-dark-surface-container transition-colors duration-100 cursor-pointer disabled:opacity-60"
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {requestingPermissions
                    ? 'Requesting Permissions...'
                    : 'Grant Available Permissions'}
                </span>
              </button>
            )}
            <div className="w-full pt-gutter-xs border-t border-dark-outline-variant flex items-center justify-between gap-gutter-sm font-mono text-mono-sm">
              <span className="text-dark-on-surface-variant">Server health</span>
              <span
                className={`uppercase ${
                  health.status === 'online'
                    ? 'text-success'
                    : health.status === 'checking'
                    ? 'text-dark-secondary'
                    : 'text-dark-outline'
                }`}
              >
                {health.status}
              </span>
            </div>
            <div className="w-full flex items-center justify-between gap-gutter-sm font-mono text-mono-sm">
              <span className="text-dark-on-surface-variant">Location permission</span>
              <span
                className={`uppercase ${
                  locationPermission === 'granted'
                    ? 'text-success'
                    : locationPermission === 'denied'
                    ? 'text-dark-error'
                    : 'text-dark-secondary'
                }`}
              >
                {locationPermission}
              </span>
            </div>
          </div>
        )}

        {accessPoints.length > 0 && filtered.length === 0 && (
          <div className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-lg text-center">
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              No live access points match this filter.
            </p>
          </div>
        )}
      </section>

      <p className="font-label text-label-sm text-dark-outline text-center pt-gutter-xs">
        Developed by Zubair Khan
      </p>
    </main>
  );
}
