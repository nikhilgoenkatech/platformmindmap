import React, { useState, useMemo, useEffect } from 'react';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { ProgressBar, SkeletonText } from '@dynatrace/strato-components/content';
import { useDqlQuery } from '@dynatrace-sdk/react-hooks';
import { Questionnaire } from '../components/Questionnaire';
import { useNav } from '../App';
import { getHealthColour, healthColourToStrato, HealthColour, THRESHOLDS } from '../config/thresholds';
import { INCIDENT_LIFECYCLE_DOMAIN } from '../domains/incidentLifecycle';
import { FOUNDATION_DOMAIN } from '../domains/foundation';
import { COST_OPTIMISATION_DOMAIN } from '../domains/costOptimisation';
import { EXPERIENCE_SECURITY_DOMAIN } from '../domains/experienceSecurity';
import { PLATFORM_ADOPTION_DOMAIN } from '../domains/platformAdoption';
import { GOVERNANCE_DOMAIN } from '../domains/governance';

type SubCapConfig = {
  id: string;
  name: string;
  category: string;
  dql: string;
  primaryMetricField: string;
  primaryMetricLabel: string;
  primaryMetricUnit: string;
};

const DOMAINS_CONFIG = [
  {
    config: FOUNDATION_DOMAIN,
    accent: 'var(--dt-color-chart-categorical-1)',
    num: 1,
    context: 'Is the platform deployed correctly and generating clean signal?',
  },
  {
    config: INCIDENT_LIFECYCLE_DOMAIN,
    accent: 'var(--dt-color-chart-categorical-2)',
    num: 2,
    context: 'Are incidents detected fast, owned clearly, and resolved efficiently?',
  },
  {
    config: COST_OPTIMISATION_DOMAIN,
    accent: 'var(--dt-color-chart-categorical-3)',
    num: 3,
    context: 'Is the customer getting maximum value per unit of Dynatrace spend?',
  },
  {
    config: EXPERIENCE_SECURITY_DOMAIN,
    accent: 'var(--dt-color-chart-categorical-4)',
    num: 4,
    context: 'Are customers experiencing the product well, and is the platform protected?',
  },
  {
    config: PLATFORM_ADOPTION_DOMAIN,
    accent: 'var(--dt-color-chart-categorical-5)',
    num: 5,
    context: 'Are the right people actually using the platform, and are they coming back?',
  },
  {
    config: GOVERNANCE_DOMAIN,
    accent: 'var(--dt-color-chart-categorical-6)',
    num: 6,
    context: 'Is the platform operated safely, compliantly, and with the right people skilled up?',
  },
] as const;

// ─── Sub-capability inline card ──────────────────────────────────────────────
interface SubCapInlineCardProps {
  cap: SubCapConfig;
  domainId: string;
  accentColor: string;
}

const SubCapInlineCard = ({ cap, domainId, accentColor }: SubCapInlineCardProps) => {
  const { goDetail } = useNav();

  const { data, isLoading, isError } = useDqlQuery(
    { body: { query: cap.dql } },
    { autoFetch: true, autoFetchOnUpdate: false },
  );

  const { value, health } = useMemo(() => {
    if (!data?.records?.length) return { value: null, health: 'amber' as HealthColour };
    const record = data.records[0];
    if (!record) return { value: null, health: 'amber' as HealthColour };
    const raw = record[cap.primaryMetricField];
    const numVal = typeof raw === 'number' ? Math.round(raw * 10) / 10 : null;

    const domainThresholds = THRESHOLDS[domainId as keyof typeof THRESHOLDS];
    let h: HealthColour = 'amber';
    if (domainThresholds && numVal !== null) {
      const t = (domainThresholds as Record<string, { green: number; amber: number }>)[cap.id];
      if (t) {
        const invert = cap.id === 'avgDurationMin' || cap.id === 'resolutionTime';
        h = getHealthColour(numVal, t, invert);
      }
    }
    return { value: numVal, health: h };
  }, [data, cap.primaryMetricField, cap.id, domainId]);

  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={() => goDetail(domainId, cap.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered
          ? 'var(--dt-color-surface-raised)'
          : 'var(--dt-color-surface-default)',
        border: `1px solid ${hovered ? 'var(--dt-color-border-emphasize)' : 'var(--dt-color-border-default)'}`,
        borderLeft: `3px solid ${accentColor}`,
        borderRadius: '8px',
        padding: '12px 14px',
        cursor: 'pointer',
        textAlign: 'left',
        width: '100%',
        transition: 'background 0.15s, border-color 0.15s',
        outline: 'none',
      }}
    >
      {/* Header row */}
      <Flex justifyContent="space-between" alignItems="flex-start" style={{ marginBottom: '6px' }}>
        <Text style={{ fontWeight: 600, fontSize: '13px', color: 'var(--dt-color-text-default)' }}>
          {cap.name}
        </Text>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 700,
            padding: '2px 6px',
            borderRadius: '4px',
            background: `color-mix(in srgb, ${accentColor} 15%, transparent)`,
            color: accentColor,
            whiteSpace: 'nowrap',
            marginLeft: '8px',
            flexShrink: 0,
          }}
        >
          {cap.category}
        </span>
      </Flex>

      {/* Metric label */}
      <Text
        style={{
          fontSize: '11px',
          color: 'var(--dt-color-text-reduced-emphasis)',
          marginBottom: '8px',
          display: 'block',
        }}
      >
        {cap.primaryMetricLabel}
      </Text>

      {/* Value / loading */}
      {isLoading && (
        <Flex flexDirection="column" gap={4}>
          <SkeletonText />
        </Flex>
      )}
      {isError && !isLoading && (
        <Text style={{ fontSize: '12px', color: 'var(--dt-color-text-reduced-emphasis)' }}>
          Query failed
        </Text>
      )}
      {!isLoading && !isError && (
        <Flex alignItems="center" gap={8}>
          <Heading level={4} as="h4" style={{ lineHeight: 1, whiteSpace: 'nowrap' }}>
            {value !== null
              ? `${value}${cap.primaryMetricUnit ? ` ${cap.primaryMetricUnit}` : ''}`
              : '—'}
          </Heading>
          <ProgressBar
            value={value !== null ? Math.min(100, Math.abs(value)) : 0}
            color={healthColourToStrato(health)}
            density="condensed"
            aria-label={`${cap.name} health`}
            style={{ flex: 1 }}
          />
        </Flex>
      )}
    </button>
  );
};

// ─── Domain panel ─────────────────────────────────────────────────────────────
interface DomainPanelProps {
  config: {
    id: string;
    name: string;
    painStatement: string;
    subCapabilities: readonly SubCapConfig[];
  };
  accent: string;
  num: number;
  context: string;
  expanded: boolean;
  onToggle: () => void;
}

const DomainPanel = ({ config, accent, num, context, expanded, onToggle }: DomainPanelProps) => {
  return (
    <div
      style={{
        borderRadius: '12px',
        border: '1px solid var(--dt-color-border-default)',
        background: 'var(--dt-color-surface-raised)',
        overflow: 'hidden',
      }}
    >
      {/* Clickable header */}
      <button
        onClick={onToggle}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '16px',
          padding: '16px 20px',
          width: '100%',
          background: 'transparent',
          border: 'none',
          borderLeft: `4px solid ${accent}`,
          cursor: 'pointer',
          textAlign: 'left',
          outline: 'none',
        }}
      >
        {/* Domain pill */}
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            padding: '4px 10px',
            borderRadius: '20px',
            whiteSpace: 'nowrap',
            marginTop: '2px',
            background: `color-mix(in srgb, ${accent} 15%, transparent)`,
            color: accent,
            flexShrink: 0,
          }}
        >
          {num} · {config.name}
        </span>

        {/* Meta text */}
        <div style={{ flex: 1 }}>
          <Heading level={5} as="h2" style={{ color: accent, marginBottom: '3px' }}>
            {config.name}
          </Heading>
          <Text
            style={{
              fontSize: '11px',
              color: 'var(--dt-color-text-reduced-emphasis)',
              display: 'block',
              marginBottom: '2px',
            }}
          >
            {context}
          </Text>
          <Text style={{ fontSize: '11px', color: 'var(--dt-color-text-reduced-emphasis)', fontStyle: 'italic' }}>
            {config.painStatement}
          </Text>
        </div>

        {/* Expand chevron */}
        <span
          style={{
            fontSize: '16px',
            color: 'var(--dt-color-text-reduced-emphasis)',
            transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)',
            transition: 'transform 0.2s',
            flexShrink: 0,
            marginTop: '4px',
            display: 'block',
          }}
        >
          ▾
        </span>
      </button>

      {/* Expanded body */}
      {expanded && (
        <div style={{ padding: '0 20px 16px' }}>
          {config.subCapabilities.length === 0 ? (
            <div
              style={{
                padding: '20px',
                textAlign: 'center',
                background: 'var(--dt-color-surface-default)',
                borderRadius: '8px',
                border: '1px dashed var(--dt-color-border-default)',
              }}
            >
              <Text style={{ color: 'var(--dt-color-text-reduced-emphasis)', fontSize: '13px' }}>
                Coming soon — signal definitions in progress.
              </Text>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '8px',
              }}
            >
              {config.subCapabilities.map((cap) => (
                <SubCapInlineCard
                  key={cap.id}
                  cap={cap as SubCapConfig}
                  domainId={config.id}
                  accentColor={accent}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Home screen ──────────────────────────────────────────────────────────────
interface HomeScreenProps {
  expandedDomain: string | null;
}

export const HomeScreen = ({ expandedDomain }: HomeScreenProps) => {
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(
    expandedDomain ? new Set([expandedDomain]) : new Set(),
  );
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);

  // Auto-expand when questionnaire routes here
  useEffect(() => {
    if (expandedDomain) {
      setExpandedDomains((prev) => new Set([...prev, expandedDomain]));
      setShowQuestionnaire(false);
    }
  }, [expandedDomain]);

  const toggle = (id: string) => {
    setExpandedDomains((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div style={{ padding: 'var(--dt-space-400)' }}>
      {/* Top bar */}
      <Flex
        justifyContent="space-between"
        alignItems="center"
        style={{
          marginBottom: 'var(--dt-space-300)',
          paddingBottom: 'var(--dt-space-300)',
          borderBottom: '1px solid var(--dt-color-border-default)',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <Heading level={2} as="h1">
            Platform Health
          </Heading>
          <Text style={{ fontSize: '12px', color: 'var(--dt-color-text-reduced-emphasis)', marginTop: '2px' }}>
            {DOMAINS_CONFIG.length} domains · click a domain to load signals from your tenant
          </Text>
        </div>
        <Button variant="emphasized" onClick={() => setShowQuestionnaire((v) => !v)}>
          Guide me
        </Button>
      </Flex>

      {/* Questionnaire */}
      {showQuestionnaire && (
        <div style={{ marginBottom: 'var(--dt-space-400)' }}>
          <Questionnaire onClose={() => setShowQuestionnaire(false)} />
        </div>
      )}

      {/* Domain cards */}
      <Flex flexDirection="column" gap={12}>
        {DOMAINS_CONFIG.map(({ config, accent, num, context }) => (
          <DomainPanel
            key={config.id}
            config={config as DomainPanelProps['config']}
            accent={accent}
            num={num}
            context={context}
            expanded={expandedDomains.has(config.id)}
            onToggle={() => toggle(config.id)}
          />
        ))}
      </Flex>
    </div>
  );
};
