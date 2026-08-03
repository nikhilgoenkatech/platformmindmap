import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDqlQuery } from '@dynatrace-sdk/react-hooks';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { SkeletonText } from '@dynatrace/strato-components/content';
import { AppBreadcrumbs } from '../components/AppBreadcrumbs';
import { useNav } from '../App';
import { WORKSPACE_DOMAINS, DiagnosticCheck, FindingCard } from '../config/diagnosticChecks';

type Records = Record<string, unknown>[];

// ── Diagnostic Check Card (Level 3) ─────────────────────────────────────────
interface DiagnosticCheckCardProps {
  check: DiagnosticCheck;
  accentVar: string;
  isActive: boolean;
  onClick: () => void;
  onRecordsLoaded: (checkId: string, records: Records) => void;
}

const DiagnosticCheckCard = ({
  check,
  accentVar,
  isActive,
  onClick,
  onRecordsLoaded,
}: DiagnosticCheckCardProps) => {
  const { data, isLoading, isError } = useDqlQuery(
    { body: { query: check.dql } },
    { autoFetch: true, autoFetchOnUpdate: false },
  );

  const records = useMemo(
    () => ((data?.records ?? []).filter(Boolean)) as Records,
    [data],
  );

  useEffect(() => {
    if (!isLoading && !isError && data?.records) {
      onRecordsLoaded(check.id, records);
    }
  }, [isLoading, isError, records, check.id, onRecordsLoaded]);

  const formatted = useMemo(() => {
    if (isLoading || isError) return null;
    return check.formatting.formatCard(records);
  }, [isLoading, isError, records, check.formatting]);

  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      whileHover={{ y: -2 }}
      whileTap={{ y: 0 }}
      onClick={onClick}
      style={{
        background: 'var(--dt-colors-background-surface-default, #fff)',
        border: `1px solid ${isActive ? accentVar : 'var(--dt-colors-border-neutral-default, #dadbe4)'}`,
        borderRadius: '10px',
        padding: '18px',
        cursor: 'pointer',
        textAlign: 'left',
        width: '100%',
        outline: 'none',
        boxSizing: 'border-box',
      }}
    >
      {/* Category label */}
      <span
        style={{
          display: 'block',
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: accentVar,
          marginBottom: '6px',
        }}
      >
        {check.category}
      </span>

      {/* Title */}
      <Text
        style={{
          fontSize: '13px',
          fontWeight: 600,
          display: 'block',
          marginBottom: check.description ? '6px' : '14px',
          lineHeight: 1.35,
        }}
      >
        {check.title}
      </Text>

      {/* Description */}
      {check.description && (
        <Text
          style={{
            fontSize: '11px',
            color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
            display: 'block',
            marginBottom: '16px',
            lineHeight: 1.5,
          }}
        >
          {check.description}
        </Text>
      )}

      {/* Metric row + bar */}
      {isLoading && <SkeletonText />}
      {isError && !isLoading && (
        <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', fontSize: '12px' }}>
          Query failed
        </Text>
      )}
      {!isLoading && !isError && formatted && (
        <>
          {/* Label + value row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
            <Text style={{ fontSize: '11px', color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>
              {formatted.label ?? formatted.detail}
            </Text>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: isActive ? accentVar : 'var(--dt-colors-text-neutral-default, #2f2f4f)',
                marginLeft: '8px',
                flexShrink: 0,
              }}
            >
              {formatted.primary}
            </span>
          </div>

          {/* Progress bar — only when percent is available */}
          {typeof formatted.percent === 'number' ? (
            <div
              style={{
                height: '5px',
                borderRadius: '3px',
                background: 'var(--dt-colors-border-neutral-default, #dadbe4)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  borderRadius: '3px',
                  width: `${Math.min(100, Math.max(0, formatted.percent))}%`,
                  background: accentVar,
                  transition: 'width 0.55s cubic-bezier(0.34, 1.2, 0.64, 1)',
                }}
              />
            </div>
          ) : (
            // No bar — show the detail text instead
            <Text style={{ fontSize: '11px', color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', display: 'block' }}>
              {formatted.detail}
            </Text>
          )}
        </>
      )}

      {/* Active indicator */}
      {!isLoading && !isError && (
        <Text
          style={{
            fontSize: '10px',
            color: isActive ? accentVar : 'var(--dt-colors-text-neutral-subdued, #595a7d)',
            marginTop: '12px',
            display: 'block',
            transition: 'color 0.18s',
          }}
        >
          {isActive ? 'Details open ▾' : 'Tap to inspect →'}
        </Text>
      )}
    </motion.button>
  );
};

// ── Detail Side Panel (Level 4) ──────────────────────────────────────────────
interface DiagnosticDetailPanelProps {
  check: DiagnosticCheck;
  records: Records;
  accentVar: string;
  onClose: () => void;
}

// ── Mini dual-bar row used inside finding cards ───────────────────────────────
const MiniBar = ({
  label,
  percent,
  accentVar,
  dimmed,
}: {
  label: string;
  percent: number;
  accentVar: string;
  dimmed?: boolean;
}) => (
  <div style={{ marginBottom: '4px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '3px' }}>
      <span style={{ fontSize: '10px', color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>{label}</span>
      <span style={{ fontSize: '10px', fontWeight: 600, color: dimmed ? 'var(--dt-colors-text-neutral-subdued, #595a7d)' : accentVar }}>
        {percent.toFixed(1)}%
      </span>
    </div>
    <div style={{ height: '4px', borderRadius: '2px', background: 'var(--dt-colors-border-neutral-default, #dadbe4)', overflow: 'hidden' }}>
      <div
        style={{
          height: '100%',
          borderRadius: '2px',
          width: `${Math.min(100, Math.max(0, percent))}%`,
          background: dimmed ? 'var(--dt-colors-text-neutral-subdued, #595a7d)' : accentVar,
          transition: 'width 0.55s cubic-bezier(0.34, 1.2, 0.64, 1)',
          opacity: dimmed ? 0.5 : 1,
        }}
      />
    </div>
  </div>
);

const DiagnosticDetailPanel = ({
  check,
  records,
  accentVar,
  onClose,
}: DiagnosticDetailPanelProps) => {
  const signals      = useMemo(() => check.formatting.formatSignals(records),           [check, records]);
  const findingCards = useMemo(() => check.formatting.formatFindingCards?.(records) ?? null, [check, records]);
  const remedy       = useMemo(() => check.formatting.formatRemedy(records),            [check, records]);

  return (
    <motion.div
      key="panel"
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 30, stiffness: 260 }}
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        width: '400px',
        maxWidth: '92vw',
        height: '100vh',
        background: 'var(--dt-colors-background-surface-default, #fff)',
        borderLeft: `3px solid ${accentVar}`,
        overflowY: 'auto',
        zIndex: 200,
        padding: '24px',
        boxSizing: 'border-box',
      }}
    >
      {/* Header */}
      <Flex justifyContent="space-between" alignItems="flex-start" style={{ marginBottom: '24px' }}>
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '2px 8px',
              borderRadius: '20px',
              background: 'var(--dt-colors-background-container-neutral-default, #f2f2f5)',
              color: accentVar,
              marginBottom: '8px',
            }}
          >
            {check.category}
          </span>
          <Heading level={5} as="h2">{check.title}</Heading>
        </div>
        <Button variant="default" size="condensed" onClick={onClose}>✕</Button>
      </Flex>

      {/* Observed Signals — finding cards when available, bullets otherwise */}
      <section style={{ marginBottom: '24px' }}>
        <Text
          style={{
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
            marginBottom: '14px',
            display: 'block',
          }}
        >
          {findingCards ? 'Findings by Category' : 'Observed Signals'}
        </Text>

        {findingCards && findingCards.length > 0 ? (
          <Flex flexDirection="column" gap={12}>
            {findingCards.map((card: FindingCard, i: number) => {
              const isLowest  = i === 0;
              const isHighest = i === findingCards.length - 1;
              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.25, ease: 'easeOut' }}
                  style={{
                    background: 'var(--dt-colors-background-container-neutral-default, #f2f2f5)',
                    border: `1px solid ${isLowest ? accentVar : 'var(--dt-colors-border-neutral-default, #dadbe4)'}`,
                    borderRadius: '8px',
                    padding: '12px 14px',
                  }}
                >
                  {/* Header: category + badge + problem count */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', color: accentVar }}>
                        {card.title}
                      </span>
                      {(isLowest || isHighest) && (
                        <span style={{
                          fontSize: '9px',
                          fontWeight: 700,
                          letterSpacing: '0.05em',
                          padding: '1px 5px',
                          borderRadius: '10px',
                          background: accentVar,
                          color: '#fff',
                        }}>
                          {isLowest ? 'LOWEST' : 'HIGHEST'}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '10px', color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>
                      {card.total} problem{card.total !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Prominent RCA percentage */}
                  <div style={{ marginBottom: '10px' }}>
                    <span style={{
                      fontSize: '22px',
                      fontWeight: 700,
                      color: accentVar,
                      lineHeight: 1,
                    }}>
                      {card.primaryPercent.toFixed(1)}%
                    </span>
                    <span style={{
                      fontSize: '11px',
                      color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
                      marginLeft: '6px',
                    }}>
                      root cause identified
                    </span>
                  </div>

                  {/* Bars */}
                  <MiniBar label={card.primaryLabel} percent={card.primaryPercent} accentVar={accentVar} />
                  <MiniBar label={card.secondaryLabel} percent={card.secondaryPercent} accentVar={accentVar} dimmed />
                </motion.div>
              );
            })}
          </Flex>
        ) : (
          <Flex flexDirection="column" gap={8}>
            {signals.map((signal, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06, duration: 0.25, ease: 'easeOut' }}
                style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}
              >
                <div
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: '50%',
                    background: accentVar,
                    marginTop: '8px',
                    flexShrink: 0,
                  }}
                />
                <Text style={{ lineHeight: 1.55, fontSize: '13px' }}>
                  {signal}
                </Text>
              </motion.div>
            ))}
          </Flex>
        )}
      </section>

      <div
        style={{
          height: 1,
          background: 'var(--dt-colors-border-neutral-default, #dadbe4)',
          marginBottom: '24px',
        }}
      />

      {/* Suggested Remedy */}
      <section style={{ marginBottom: '24px' }}>
        <Text
          style={{
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
            marginBottom: '12px',
            display: 'block',
          }}
        >
          Suggested Remedy
        </Text>
        <div
          style={{
            background: 'var(--dt-colors-background-container-neutral-default, #f2f2f5)',
            border: '1px solid var(--dt-colors-border-neutral-default, #dadbe4)',
            borderRadius: '8px',
            padding: '14px 16px',
          }}
        >
          <Text style={{ lineHeight: 1.65, fontSize: '13px' }}>{remedy}</Text>
        </div>
      </section>

      {/* Go Deeper */}
      {check.linkedApp && (
        <>
          <div
            style={{
              height: 1,
              background: 'var(--dt-colors-border-neutral-default, #dadbe4)',
              marginBottom: '24px',
            }}
          />
          <section>
            <Text
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
                marginBottom: '12px',
                display: 'block',
              }}
            >
              Go Deeper
            </Text>
            <a
              href={check.linkedApp.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'block',
                padding: '14px 16px',
                background: 'var(--dt-colors-background-base-default, #f9f9fa)',
                border: `1px solid ${accentVar}`,
                borderRadius: '8px',
                textDecoration: 'none',
              }}
            >
              <Text style={{ fontWeight: 600, color: accentVar, display: 'block', marginBottom: '2px' }}>
                {check.linkedApp.name} →
              </Text>
              <Text style={{ fontSize: '12px', color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>
                {check.linkedApp.description}
              </Text>
            </a>
          </section>
        </>
      )}
    </motion.div>
  );
};

// ── Backdrop overlay ──────────────────────────────────────────────────────────
const Backdrop = ({ onClick }: { onClick: () => void }) => (
  <motion.div
    key="backdrop"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
    onClick={onClick}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.2)',
      zIndex: 150,
    }}
  />
);

// ── Diagnostic Workspace (Level 3) ───────────────────────────────────────────
interface DiagnosticWorkspaceProps {
  domainId: string;
  activeCheckId: string | null;
}

export const DiagnosticWorkspace = ({
  domainId,
  activeCheckId,
}: DiagnosticWorkspaceProps) => {
  const { openCheck, closeCheck, goSummary } = useNav();
  const domain = WORKSPACE_DOMAINS.find((d) => d.id === domainId);
  const [checkRecords, setCheckRecords] = useState<Record<string, Records>>({});

  const handleRecordsLoaded = useCallback((checkId: string, records: Records) => {
    setCheckRecords((prev) => {
      if (prev[checkId]) return prev;
      return { ...prev, [checkId]: records };
    });
  }, []);

  const activeCheck  = domain?.checks.find((c) => c.id === activeCheckId) ?? null;
  const activeRecords = activeCheckId ? (checkRecords[activeCheckId] ?? []) : [];

  if (!domain) {
    return (
      <div style={{ padding: '24px' }}>
        <Text>Domain not found.</Text>
        <Button onClick={() => goSummary(domainId)}>Back</Button>
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          padding: '24px',
          maxWidth: '900px',
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box',
          // Shift left when panel is open so content stays visible
          paddingRight: activeCheck ? '420px' : '24px',
          transition: 'padding-right 0.3s ease',
        }}
      >
        <AppBreadcrumbs showWorkspace />

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{ marginTop: '20px' }}
        >
          {/* Domain header */}
          <Flex
            alignItems="flex-end"
            justifyContent="space-between"
            style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}
          >
            <div style={{ borderLeft: `4px solid ${domain.accentVar}`, paddingLeft: '14px' }}>
              <Text
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: domain.accentVar,
                  display: 'block',
                  marginBottom: '4px',
                }}
              >
                Diagnostic Checks
              </Text>
              <Heading level={3} as="h1" style={{ marginBottom: '4px' }}>
                {domain.name}
              </Heading>
              <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', fontSize: '12px' }}>
                {domain.checks.length} check{domain.checks.length !== 1 ? 's' : ''} · tap a card to inspect
              </Text>
            </div>
            <Button variant="default" size="condensed" onClick={() => goSummary(domainId)}>
              ← Back to summary
            </Button>
          </Flex>

          {/* Cards grid */}
          {domain.checks.length === 0 ? (
            <div
              style={{
                padding: '40px 24px',
                textAlign: 'center',
                background: 'var(--dt-colors-background-surface-default, #fff)',
                border: '1px dashed var(--dt-colors-border-neutral-default, #dadbe4)',
                borderRadius: '10px',
              }}
            >
              <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>
                Signal definitions for this domain are coming soon.
              </Text>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: '16px',
              }}
            >
              {domain.checks.map((check, i) => (
                <motion.div
                  key={check.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.28, ease: 'easeOut' }}
                >
                  <DiagnosticCheckCard
                    check={check}
                    accentVar={domain.accentVar}
                    isActive={activeCheckId === check.id}
                    onClick={() =>
                      activeCheckId === check.id ? closeCheck() : openCheck(check.id)
                    }
                    onRecordsLoaded={handleRecordsLoaded}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Level 4 — side panel + backdrop */}
      <AnimatePresence>
        {activeCheck && (
          <>
            <Backdrop onClick={closeCheck} />
            <DiagnosticDetailPanel
              check={activeCheck}
              records={activeRecords}
              accentVar={domain.accentVar}
              onClose={closeCheck}
            />
          </>
        )}
      </AnimatePresence>
    </>
  );
};
