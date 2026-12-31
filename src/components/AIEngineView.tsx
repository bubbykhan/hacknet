import { Sparkles, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { SavedAuditProfile } from '../services/firestoreSync';
import { LogTone, WordlistState } from '../types/hacknet';
import { QwenInferenceCard } from './QwenInferenceCard';

interface AIEngineViewProps {
  wordlist: WordlistState;
  savedProfiles: SavedAuditProfile[];
  signedIn: boolean;
  checking: boolean;
  onRequestWordlist: (config: {
    company: string;
    industry: WordlistState['industry'];
    count: number;
  }) => void;
  onDeleteProfile: (id: string) => void;
  onSelectProfile: (profile: SavedAuditProfile) => void;
  onQueueInMonitor: () => void;
  onLogEvent?: (message: string, tone: LogTone) => void;
}

export function AIEngineView({
  wordlist,
  savedProfiles,
  signedIn,
  checking,
  onRequestWordlist,
  onDeleteProfile,
  onSelectProfile,
  onQueueInMonitor,
  onLogEvent,
}: AIEngineViewProps) {
  const [company, setCompany] = useState(wordlist.company);
  const [industry, setIndustry] = useState<WordlistState['industry']>(wordlist.industry);
  const [count, setCount] = useState(wordlist.count);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onRequestWordlist({
      company: company.trim(),
      industry,
      count,
    });
  };

  return (
    <main className="relative z-10 flex-1 px-page-margin pt-gutter-md pb-24 flex flex-col gap-gutter-sm">
      <QwenInferenceCard onLogEvent={onLogEvent} />

      {/* Target Context Form */}
      <section
        className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-md"
        aria-label="AI Wordlist Generator"
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h1 className="font-headline text-headline-md text-dark-on-surface">
              AI Wordlist &amp; Mask
            </h1>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Read-only profile preview · requires connected backend
            </p>
          </div>
          <span className="font-label text-label-sm px-gutter-sm py-0.5 bg-dark-surface-variant text-dark-on-surface-variant rounded-sm shrink-0">
            Standby
          </span>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="company-input"
              className="font-label text-label-sm text-dark-on-surface-variant"
            >
              Company / SSID Entity
            </label>
            <input
              id="company-input"
              type="text"
              maxLength={120}
              placeholder="Enter target entity name"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded text-body-md text-dark-on-surface placeholder:text-dark-outline focus:border-dark-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="industry-select"
                className="font-label text-label-sm text-dark-on-surface-variant"
              >
                Industry
              </label>
              <select
                id="industry-select"
                value={industry}
                onChange={(e) =>
                  setIndustry(e.target.value as WordlistState['industry'])
                }
                className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded text-body-md text-dark-on-surface focus:border-dark-primary focus:outline-none"
              >
                <option value="Retail">Retail</option>
                <option value="Tech">Tech</option>
                <option value="Healthcare">Healthcare</option>
                <option value="General">General</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="count-select"
                className="font-label text-label-sm text-dark-on-surface-variant"
              >
                Wordlist Size
              </label>
              <select
                id="count-select"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded font-mono text-mono-md text-dark-on-surface focus:border-dark-primary focus:outline-none"
              >
                <option value={500}>500 words</option>
                <option value={1000}>1,000 words</option>
                <option value={2500}>2,500 words</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={checking}
            className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary transition-colors duration-100 ease-out cursor-pointer disabled:opacity-75"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {checking
                ? 'Checking Server...'
                : signedIn
                ? 'Save Profile to Cloud'
                : 'Save Profile & Check Server'}
            </span>
          </button>
        </form>
      </section>

      {/* Saved Cloud Profiles (only real user-saved records) */}
      <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-dark-on-surface">
            Saved Profiles
          </h2>
          <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
            {signedIn ? `${savedProfiles.length} synced` : 'Local'}
          </span>
        </header>

        {savedProfiles.length > 0 ? (
          <div className="flex flex-col gap-gutter-xs">
            {savedProfiles.map((profile) => (
              <div
                key={profile.id}
                className="bg-dark-surface-container-low border border-dark-outline-variant rounded px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-sm"
              >
                <button
                  type="button"
                  onClick={() => {
                    setCompany(profile.company);
                    setIndustry(profile.industry);
                    setCount(profile.count);
                    onSelectProfile(profile);
                  }}
                  className="flex flex-col text-left min-w-0 flex-1 cursor-pointer"
                >
                  <span className="font-mono text-mono-sm text-dark-on-surface truncate">
                    {profile.company}
                  </span>
                  <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                    {profile.industry} · {profile.count} words
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${profile.company}`}
                  onClick={() => onDeleteProfile(profile.id)}
                  className="inline-flex items-center justify-center w-7 h-7 rounded border border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-error hover:text-dark-error cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="font-body text-body-sm text-dark-on-surface-variant bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm">
            {signedIn
              ? 'No saved profiles in Firestore yet.'
              : 'Sign in with Google in Settings to sync saved profiles across devices.'}
          </p>
        )}
      </article>

      {/* Wordlist Preview (honest empty state) */}
      <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 className="font-mono text-mono-md text-dark-on-surface truncate">
              {wordlist.filename ?? 'No wordlist loaded'}
            </h2>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums truncate">
              {wordlist.status}
            </span>
          </div>
          <span
            role="status"
            className="inline-flex items-center px-gutter-sm py-gutter-xs bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface-variant rounded-sm shrink-0 font-label text-label-sm"
          >
            Empty
          </span>
        </header>

        <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm font-mono text-mono-sm text-dark-on-surface-variant flex flex-col gap-gutter-xs tabular-nums">
          <span>
            No sample candidates shown. Connect an authorized backend server to populate live data.
          </span>
        </div>
      </article>

      {/* Predicted Brute Force Mask (no simulated values) */}
      <article className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-dark-on-surface">
            Predicted Brute Force Mask
          </h2>
          <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums shrink-0">
            -a 3
          </span>
        </header>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Mask pattern
            </span>
            <span className="font-mono text-mono-md text-dark-on-surface-variant">
              {wordlist.maskPattern ?? '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Predicted length
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {wordlist.predictedLength !== null ? `${wordlist.predictedLength} chars` : '—'}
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
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              AI confidence
            </span>
            <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
              {wordlist.aiConfidence !== null ? `${wordlist.aiConfidence}%` : '—'}
            </span>
          </div>
        </div>

        <footer className="pt-gutter-xs">
          <button
            type="button"
            onClick={onQueueInMonitor}
            className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant rounded font-label text-label-lg hover:bg-dark-surface-container transition-colors duration-100 ease-out cursor-pointer"
          >
            Open in Monitor
          </button>
        </footer>
      </article>

      <p className="font-label text-label-sm text-dark-outline text-center pt-gutter-xs">
        Developed by Zubair Khan
      </p>
    </main>
  );
}
