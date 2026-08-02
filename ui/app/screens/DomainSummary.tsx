import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useDqlQuery } from '@dynatrace-sdk/react-hooks';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { SkeletonText } from '@dynatrace/strato-components/content';
import { AppBreadcrumbs } from '../components/AppBreadcrumbs';
import { useNav } from '../App';
import { WORKSPACE_DOMAINS } from '../config/diagnosticChecks';

type Records = Record<string, unknown>[];

interface ObservationBulletProps {
  text: string;
  accent: string;
  delay: number;
}

const ObservationBullet = ({ text, accent, delay }: ObservationBulletProps) => (
  <motion.div
    initial={{ opacity: 0, x: -8 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay, duration: 0.3, ease: 'easeOut' }}
    style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}
  >
    <div
      style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: accent,
        marginTop: '7px',
        flexShrink: 0,
      }}
    />
    <Text style={{ lineHeight: 1.6 }}>
      {text}
    </Text>
  </motion.div>
);

interface DomainSummaryProps {
  domainId: string;
}

export const DomainSummary = ({ domainId }: DomainSummaryProps) => {
  const { goMap, goWorkspace } = useNav();
  const domain = WORKSPACE_DOMAINS.find((d) => d.id === domainId);
  const primaryCheck = domain?.checks.find((c) => c.id === domain.primaryCheckId);

  const { data, isLoading } = useDqlQuery(
    { body: { query: primaryCheck?.dql ?? '' } },
    { autoFetch: !!primaryCheck?.dql, autoFetchOnUpdate: false },
  );

  const observations: string[] = useMemo(() => {
    if (!domain || !primaryCheck) {
      return domain ? ['Signal definitions for this domain are coming soon.'] : [];
    }
    if (isLoading) return [];
    const records = ((data?.records ?? []).filter(Boolean)) as Records;
    return primaryCheck.formatting.formatSignals(records).slice(0, 3);
  }, [data, isLoading, domain, primaryCheck]);

  if (!domain) {
    return (
      <div style={{ padding: '24px' }}>
        <Text>Domain not found.</Text>
        <Button onClick={goMap}>Back</Button>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: '24px',
        maxWidth: '680px',
        margin: '0 auto',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <AppBreadcrumbs showSummary />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        style={{ marginTop: '24px' }}
      >
        {/* Domain header */}
        <div
          style={{
            borderLeft: `4px solid ${domain.accentVar}`,
            paddingLeft: '16px',
            marginBottom: '28px',
          }}
        >
          <Text
            style={{
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: domain.accentVar,
              marginBottom: '6px',
              display: 'block',
            }}
          >
            Domain
          </Text>
          <Heading level={2} as="h1" style={{ marginBottom: '6px' }}>
            {domain.name}
          </Heading>
          <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', fontStyle: 'italic' }}>
            {domain.context}
          </Text>
        </div>

        {/* Observed signals card — Strato surface, no glass */}
        <div
          style={{
            background: 'var(--dt-colors-background-surface-default, #fff)',
            border: '1px solid var(--dt-colors-border-neutral-default, #dadbe4)',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '20px',
          }}
        >
          <Text
            style={{
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
              marginBottom: '18px',
              display: 'block',
            }}
          >
            Observed from your tenant
          </Text>

          {isLoading ? (
            <Flex flexDirection="column" gap={12}>
              <SkeletonText />
              <SkeletonText />
            </Flex>
          ) : (
            <Flex flexDirection="column" gap={12}>
              {observations.length > 0 ? (
                observations.map((obs, i) => (
                  <ObservationBullet
                    key={i}
                    text={obs}
                    accent={domain.accentVar}
                    delay={i * 0.07}
                  />
                ))
              ) : (
                <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>
                  No data available from this domain's primary signal.
                </Text>
              )}
            </Flex>
          )}
        </div>

        {/* Pain statement — accent-tinted surface, theme-safe */}
        <div
          style={{
            background: `var(--dt-colors-background-container-neutral-default, #f2f2f5)`,
            border: `1px solid var(--dt-colors-border-neutral-default, #dadbe4)`,
            borderRadius: '10px',
            padding: '14px 18px',
            marginBottom: '28px',
          }}
        >
          <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', fontStyle: 'italic' }}>
            {domain.painStatement}
          </Text>
        </div>

        {/* CTA */}
        <Flex gap={12} alignItems="center">
          {domain.checks.length > 0 ? (
            <Button variant="emphasized" onClick={() => goWorkspace(domainId)}>
              Explore Diagnostics
            </Button>
          ) : (
            <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)' }}>
              Diagnostic checks for this domain are coming soon.
            </Text>
          )}
          <Button variant="default" onClick={goMap}>
            Back to map
          </Button>
        </Flex>
      </motion.div>
    </div>
  );
};
