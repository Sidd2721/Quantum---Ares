import { useState } from 'react';
import { ArrowUpRight, Check, Command, Download, Eye, Moon, Sun, Terminal, TriangleAlert } from 'lucide-react';
import { Button, EmptyState, ErrorState, Field, IconButton, Input, KeyHint, Meter, MonoLabel, PageHeader, Panel, PasswordInput, ScoreDial, Section, SeverityPill, SignedSeal, Skeleton, Stat, Surface, Tabs } from '../../design';
import { useTheme } from '../hooks/useTheme';

const TAB_ITEMS = [
  { id: 'signals', label: 'Signals' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'activity', label: 'Activity' },
];

export function DesignKitPage() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('signals');

  return (
    <main className="qa-page qa-liquid-page qa-dev-kit-page">
      <PageHeader
        eyebrow="DEV / KIT / U1"
        title={<>A working kit for <em>serious</em> signals.</>}
        description="The Architect's Terminal specimen page keeps interaction patterns, semantic states, and responsive behavior visible while the rest of the product is being migrated."
        actions={(
          <div className="qa-design-page-actions">
            <Button variant="secondary" type="button" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
              Use {theme === 'dark' ? 'light' : 'dark'} theme
            </Button>
            <Button type="button"><Terminal size={16} aria-hidden="true" /> Run specimen</Button>
          </div>
        )}
      />

      <section className="qa-kit-hero-grid" aria-label="Design system summary">
        <Surface variant="raised" className="qa-kit-signal-card">
          <div className="qa-kit-signal-art" aria-hidden="true">
            <span className="qa-kit-orbit qa-kit-orbit-outer" />
            <span className="qa-kit-orbit qa-kit-orbit-inner" />
            <span className="qa-kit-node qa-kit-node-a" />
            <span className="qa-kit-node qa-kit-node-b" />
            <span className="qa-kit-node qa-kit-node-c" />
            <span className="qa-kit-cross qa-kit-cross-a" />
            <span className="qa-kit-cross qa-kit-cross-b" />
          </div>
          <div className="qa-kit-signal-copy">
            <MonoLabel tone="primary">LIVE SPECIMEN / 06:42:18Z</MonoLabel>
            <h2>Evidence has a shape.</h2>
            <p>Use a quiet surface, one clear action, and a visible state transition. The interface should feel like an instrument, not a decoration layer.</p>
            <div className="qa-kit-inline-meta"><SeverityPill level="pass" label="System nominal" /><KeyHint><Command size={11} aria-hidden="true" /> K</KeyHint></div>
          </div>
        </Surface>
        <div className="qa-kit-stat-stack">
          <Surface variant="solid" className="qa-kit-stat-surface"><Stat label="SURFACE MODE" value="Raised" detail="1 active blur layer" tone="ion" /><span className="qa-kit-rule" /></Surface>
          <Surface variant="solid" className="qa-kit-stat-surface"><Stat label="TYPE SCALE" value="Bricolage" detail="Instrument Sans body" tone="copper" /><span className="qa-kit-rule" /></Surface>
          <Surface variant="solid" className="qa-kit-stat-surface"><Stat label="COLOR ROLE" value="Patina" detail="var(--qa-primary) / primary" tone="primary" /><span className="qa-kit-rule" /></Surface>
        </div>
      </section>

      <Section title="Core states" description="Every state carries a semantic label, a visible focus path, and a non-color cue.">
        <div className="qa-kit-state-grid">
          <Panel eyebrow="STATUS / SEMANTIC" title="Severity language" description="Pair tone with an icon and a readable label.">
            <div className="qa-kit-pill-stack"><SeverityPill level="critical" /><SeverityPill level="high" /><SeverityPill level="medium" /><SeverityPill level="pass" /><SeverityPill level="info" /></div>
          </Panel>
          <Panel eyebrow="STATUS / VERIFIED" title="Trust surface" description="Signature state stays explicit when a report can be shared.">
            <SignedSeal label="Report signed · RSA-2048" />
            <div className="qa-kit-spacer" />
            <div className="qa-kit-signature-row"><span className="qa-mono">sha256: 7d91…c84a</span><Button variant="ghost" type="button">Inspect <ArrowUpRight size={15} aria-hidden="true" /></Button></div>
          </Panel>
          <Panel eyebrow="STATUS / FAILURE" title="Useful interruption" description="An error should name the next recoverable action.">
            <ErrorState title="API route unavailable" description="The local service did not answer within 3 seconds. Your draft is still in this browser." action={<Button variant="secondary" type="button">Retry connection</Button>} />
          </Panel>
        </div>
      </Section>

      <Section title="Instrument controls" description="Controls are deliberately roomy, labeled, and keyboard-friendly at narrow widths.">
        <Panel eyebrow="FORM / INPUTS" title="A calm control row" actions={<IconButton label="Download kit snapshot"><Download size={17} aria-hidden="true" /></IconButton>}>
          <div className="qa-kit-form-grid">
            <Input label="Workspace label" placeholder="Northstar / prod" hint="Shown in signed report headers." autoComplete="organization" />
            <PasswordInput label="Demo access key" placeholder="Enter a temporary key" autoComplete="current-password" />
          </div>
          <div className="qa-kit-control-row"><Button type="button"><Check size={16} aria-hidden="true" /> Save specimen</Button><Button variant="secondary" type="button">Discard</Button><span className="qa-kit-form-note">No data leaves this dev route.</span></div>
        </Panel>
      </Section>

      <Section title="Evidence view" description="A dense result view can still preserve hierarchy and breathing room.">
        <div className="qa-kit-evidence-grid">
          <Panel eyebrow="ASSURANCE / COMPOSITE" title="Security index" description="A score needs a band and a reason, not just a number.">
            <div className="qa-kit-score-row"><ScoreDial score={82} label="Assurance" /><div className="qa-kit-score-copy"><SeverityPill level="pass" label="Band · Resilient" /><p>Five engines agree on the current topology. Review the two medium findings before release.</p><Meter value={82} label="Composite assurance" /></div></div>
          </Panel>
          <Panel eyebrow="NAVIGATION / TABS" title="View mode">
            <Tabs items={TAB_ITEMS} active={activeTab} onChange={setActiveTab} />
            <div className="qa-kit-tab-content" role="tabpanel"><MonoLabel>{activeTab.toUpperCase()} / READY</MonoLabel><p>{activeTab === 'signals' ? 'Primary signal is stable. Attack-path edges are quiet.' : activeTab === 'evidence' ? 'Three signed artifacts are available for review.' : 'Latest operator action was recorded 18 seconds ago.'}</p></div>
          </Panel>
        </div>
      </Section>

      <Section title="Loading and empty paths" description="The first render should communicate its state without pretending to have data.">
        <div className="qa-kit-state-grid">
          <Panel eyebrow="LOADING / SKELETON" title="Reserved structure"><div className="qa-kit-skeleton-stack"><Skeleton height={14} /><Skeleton width="72%" height={22} /><Skeleton width="92%" height={14} /><Skeleton width="52%" height={14} /></div></Panel>
          <Panel eyebrow="EMPTY / NEXT STEP" title="No scans yet"><EmptyState title="Your first topology is waiting" description="Upload a blueprint to create the first signed validation record." icon={<TriangleAlert size={28} />} action={<Button type="button">Open upload flow</Button>} /></Panel>
        </div>
      </Section>

      <footer className="qa-kit-footer"><span className="qa-mono">THEME // {theme.toUpperCase()}</span><span className="qa-mono">FONT PAYLOAD // 133.87 KB RAW</span><span className="qa-mono">ROUTE // DEV ONLY</span><Eye size={15} aria-hidden="true" /></footer>
    </main>
  );
}
