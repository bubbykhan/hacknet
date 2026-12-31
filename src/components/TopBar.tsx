import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { BackendStatus, RigSettings } from '../types/hacknet';

const LOGO_SRC = '/assets/aistudio/img_4600_00af4e_07186a47.png';

interface MainTopBarProps {
  settings: RigSettings;
  backendStatus: BackendStatus;
  onOpenSettings: () => void;
  onLogoClick: () => void;
}

export function MainTopBar({
  settings,
  backendStatus,
  onOpenSettings,
  onLogoClick,
}: MainTopBarProps) {
  const [imgError, setImgError] = useState(false);

  const portLabel = (() => {
    try {
      const parsed = new URL(settings.apiBase);
      return parsed.port ? `:${parsed.port}` : parsed.host;
    } catch {
      return ':8000';
    }
  })();

  const statusMeta =
    backendStatus === 'online'
      ? { color: 'bg-success', label: 'Server health check passed' }
      : backendStatus === 'checking'
      ? { color: 'bg-warning', label: 'Checking server health' }
      : { color: 'bg-dark-outline', label: 'Server unreachable or offline' };

  return (
    <header className="sticky top-0 z-20 bg-dark-surface border-b border-dark-outline-variant px-page-margin pt-[max(8px,env(safe-area-inset-top))] pb-gutter-sm flex items-center justify-between gap-gutter-sm">
      <button
        type="button"
        onClick={onLogoClick}
        className="flex items-center gap-gutter-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary rounded cursor-pointer"
      >
        {!imgError ? (
          <img
            src={LOGO_SRC}
            alt="HACKNET logo"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-10 h-10 object-contain shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded shrink-0 bg-dark-surface-container border border-dark-primary/60 flex items-center justify-center font-mono text-mono-sm font-semibold text-dark-primary">
            HN
          </div>
        )}
        <div className="flex flex-col">
          <span className="font-title text-title-md text-dark-on-surface tracking-wide leading-tight">
            HACKNET
          </span>
          <div className="flex items-center gap-gutter-xs mt-0.5">
            <span
              role="status"
              aria-label={statusMeta.label}
              className={`inline-block w-2 h-2 rounded-full shrink-0 ${statusMeta.color}`}
            />
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums whitespace-nowrap">
              {settings.iface} · {portLabel}
            </span>
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Open rig settings"
        className="inline-flex items-center justify-center w-9 h-9 bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant rounded hover:bg-dark-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary transition-colors duration-100 ease-out cursor-pointer shrink-0"
      >
        <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
      </button>
    </header>
  );
}

interface DetailTopBarProps {
  title: string;
  subtitle: string;
  badgeText: string;
  badgeTone?: 'success' | 'warning' | 'muted';
  backLabel: string;
  onBack: () => void;
}

export function DetailTopBar({
  title,
  subtitle,
  badgeText,
  badgeTone = 'muted',
  backLabel,
  onBack,
}: DetailTopBarProps) {
  const badgeClasses =
    badgeTone === 'success'
      ? 'border-success text-success'
      : badgeTone === 'warning'
      ? 'border-warning text-dark-secondary'
      : 'border-dark-outline-variant text-dark-on-surface-variant';

  return (
    <header className="sticky top-0 z-20 bg-dark-surface border-b border-dark-outline-variant px-page-margin pt-[max(8px,env(safe-area-inset-top))] pb-gutter-sm flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="inline-flex items-center justify-center w-9 h-9 bg-dark-surface-container-lowest text-dark-on-surface border border-dark-outline-variant rounded hover:bg-dark-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary transition-colors duration-100 ease-out cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="flex flex-col min-w-0">
          <h1 className="font-title text-title-md text-dark-on-surface truncate">
            {title}
          </h1>
          <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums truncate">
            {subtitle}
          </span>
        </div>
      </div>

      <span
        role="status"
        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-dark-surface-container-lowest border rounded-sm shrink-0 whitespace-nowrap ${badgeClasses}`}
      >
        <span className="font-label text-label-sm tabular-nums">{badgeText}</span>
      </span>
    </header>
  );
}
