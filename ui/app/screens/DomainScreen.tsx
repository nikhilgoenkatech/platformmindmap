import React, { useEffect, useMemo } from 'react';
import { Flex, Grid } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { Breadcrumbs } from '@dynatrace/strato-components-preview/navigation';
import { useDqlQuery } from '@dynatrace-sdk/react-hooks';
import { SubCapabilityCard } from '../components/SubCapabilityCard';
import { useNav } from '../App';
import {
  getHealthColour,
  HealthColour,
  THRESHOLDS,
} from '../config/thresholds';
import { INCIDENT_LIFECYCLE_DOMAIN } from '../domains/incidentLifecycle';
import { FOUNDATION_DOMAIN } from '../domains/foundation';
import { COST_OPTIMISATION_DOMAIN } from '../domains/costOptimisation';
import { EXPERIENCE_SECURITY_DOMAIN } from '../domains/experienceSecurity';
import { PLATFORM_ADOPTION_DOMAIN } from '../domains/platformAdoption';
import { GOVERNANCE_DOMAIN } from '../domains/governance';

const DOMAIN_MAP = {
  incidentLifecycle:  INCIDENT_LIFECYCLE_DOMAIN,
  foundation:         FOUNDATION_DOMAIN,
  costOptimisation:   COST_OPTIMISATION_DOMAIN,
  experienceSecurity: EXPERIENCE_SECURITY_DOMAIN,
  platformAdoption:   PLATFORM_ADOPTION_DOMAIN,
  governance:         GOVERNANCE_DOMAIN,
} as const;

function getProgressAndHealth(
  domainId: string,
  capId: string,
  value: number | null,
): { progress: number; health: HealthColour } {
  if (value === null) return { progress: 0, health: 'amber' };

  const domainThresholds = THRESHOLDS[domainId as keyof typeof THRESHOLDS];
  if (!domainThresholds) return { progress: 50, health: 'amber' };

  const key = capId as keyof typeof domainThresholds;
  const t = domainThresholds[key] as { green: number; amber: number } | undefined;
  if (!t) return { progress: 50, health: 'amber' };

  const invert = capId === 'avgDurationMin' || capId === 'resolutionTime';
  const health = getHealthColour(value, t, invert);
  const progress = Math.min(100, Math.max(0, (value / t.green) * 100));
  return { progress, health };
}

interface SubCapabilityRowProps {
  cap: { id: string; name: string; category: string; dql: string; primaryMetricField: string; primaryMetricLabel: string; primaryMetricUnit: string };
  domainId: string;
}

const SubCapabilityRow = ({ cap, domainId }: SubCapabilityRowProps) => {
  const { goDetail } = useNav();

  const { data, isLoading, isError, refetch } = useDqlQuery(
    { body: { query: cap.dql } },
    { autoFetch: false, autoFetchOnUpdate: false },
  );

  useEffect(() => {
    refetch();
  }, []);

  const { signalValue, progress, health } = useMemo(() => {
    if (!data?.records?.length) return { signalValue: null, progress: 0, health: 'amber' as HealthColour };
    const record = data.records[0];
    if (!record) return { signalValue: null, progress: 0, health: 'amber' as HealthColour };
    const raw = record[cap.primaryMetricField];
    const numValue = typeof raw === 'number' ? raw : null;
    const { progress: p, health: h } = getProgressAndHealth(domainId, cap.id, numValue);
    return { signalValue: numValue !== null ? Math.round(numValue * 10) / 10 : null, progress: p, health: h };
  }, [data, cap.primaryMetricField, domainId, cap.id]);

  return (
    <SubCapabilityCard
      name={cap.name}
      category={cap.category}
      isLoading={isLoading}
      isError={isError}
      signalValue={signalValue}
      signalLabel={cap.primaryMetricLabel}
      signalUnit={cap.primaryMetricUnit}
      health={health}
      progressValue={progress}
      onClick={() => goDetail(domainId, cap.id)}
    />
  );
};

interface DomainScreenProps {
  domain: string;
}

export const DomainScreen = ({ domain }: DomainScreenProps) => {
  const { goHome } = useNav();
  const config = DOMAIN_MAP[domain as keyof typeof DOMAIN_MAP];

  if (!config) {
    return (
      <div style={{ padding: 'var(--dt-space-500)' }}>
        <Text>Unknown domain: {domain}</Text>
        <Button onClick={goHome}>Back to Home</Button>
      </div>
    );
  }

  return (
    <div style={{ padding: 'var(--dt-space-500)' }}>
      <Breadcrumbs style={{ marginBottom: 'var(--dt-space-300)' }}>
        <Breadcrumbs.Item as="button" onClick={goHome}>
          Platform Health
        </Breadcrumbs.Item>
        <Breadcrumbs.Item>{config.name}</Breadcrumbs.Item>
      </Breadcrumbs>

      <Flex flexDirection="column" gap={8} style={{ marginBottom: 'var(--dt-space-500)' }}>
        <Heading level={2} as="h1">
          {config.name}
        </Heading>
        <Text style={{ color: 'var(--dt-color-text-reduced-emphasis)' }}>{config.painStatement}</Text>
      </Flex>

      {config.subCapabilities.length === 0 ? (
        <div
          style={{
            background: 'var(--dt-color-surface-raised)',
            border: '1px solid var(--dt-color-border-default)',
            borderRadius: 'var(--dt-border-radius-medium)',
            padding: 'var(--dt-space-500)',
            textAlign: 'center',
          }}
        >
          <Text style={{ color: 'var(--dt-color-text-reduced-emphasis)' }}>
            This domain is coming soon. DQL queries and signal definitions are in progress.
          </Text>
        </div>
      ) : (
        <Grid
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--dt-space-400)' }}
        >
          {config.subCapabilities.map((cap) => (
            <SubCapabilityRow key={cap.id} cap={cap} domainId={domain} />
          ))}
        </Grid>
      )}
    </div>
  );
};
