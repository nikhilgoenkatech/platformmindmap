import React, { useEffect, useMemo, useState } from 'react';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { SkeletonText } from '@dynatrace/strato-components/content';
import { Breadcrumbs } from '@dynatrace/strato-components-preview/navigation';
import { EmptyState } from '@dynatrace/strato-components-preview/content';
import { CodeSnippet } from '@dynatrace/strato-components-preview/content';
import { DataTable } from '@dynatrace/strato-components-preview/tables';
import { useDqlQuery } from '@dynatrace-sdk/react-hooks';
import { AssistPanel } from '../components/AssistPanel';
import { DeepDivePanel } from '../components/DeepDivePanel';
import { useNav } from '../App';
import { APP_LINKS } from '../config/appLinks';
import { INCIDENT_LIFECYCLE_DOMAIN, getResolutionTimeRecommendation, getAIContextRecommendation, getWorkflowRecommendation } from '../domains/incidentLifecycle';
import { FOUNDATION_DOMAIN, getCoverageRecommendation, getTaggingRecommendation, getServiceDetectionRecommendation } from '../domains/foundation';
import { COST_OPTIMISATION_DOMAIN, getConsumptionRecommendation, getQueryAttributionRecommendation, getLogIngestRecommendation } from '../domains/costOptimisation';
import { EXPERIENCE_SECURITY_DOMAIN, getSyntheticRecommendation, getVulnRecommendation, getRuntimeProtectionRecommendation } from '../domains/experienceSecurity';
import { PLATFORM_ADOPTION_DOMAIN } from '../domains/platformAdoption';
import { GOVERNANCE_DOMAIN } from '../domains/governance';

const ALL_DOMAINS = [
  INCIDENT_LIFECYCLE_DOMAIN,
  FOUNDATION_DOMAIN,
  COST_OPTIMISATION_DOMAIN,
  EXPERIENCE_SECURITY_DOMAIN,
  PLATFORM_ADOPTION_DOMAIN,
  GOVERNANCE_DOMAIN,
];

function findSubCap(domainId: string, subCapId: string) {
  const domain = ALL_DOMAINS.find((d) => d.id === domainId);
  if (!domain) return null;
  return (domain.subCapabilities as readonly { id: string; name: string; category: string; dql: string; primaryMetricField: string; primaryMetricLabel: string; primaryMetricUnit: string }[]).find(
    (sc) => sc.id === subCapId,
  ) ?? null;
}

function getDomainName(domainId: string): string {
  return ALL_DOMAINS.find((d) => d.id === domainId)?.name ?? domainId;
}

function buildRecommendation(domainId: string, subCapId: string, records: Record<string, unknown>[]): string {
  const r0 = records[0] ?? {};

  if (domainId === 'incidentLifecycle') {
    if (subCapId === 'resolutionTime') {
      return getResolutionTimeRecommendation(
        typeof r0['avgDurationMin'] === 'number' ? r0['avgDurationMin'] : 0,
        typeof r0['total'] === 'number' ? r0['total'] : 0,
      );
    }
    if (subCapId === 'aiContext') {
      return getAIContextRecommendation(
        typeof r0['rootCauseRate'] === 'number' ? r0['rootCauseRate'] : 0,
        typeof r0['userContextRate'] === 'number' ? r0['userContextRate'] : 0,
        typeof r0['total'] === 'number' ? r0['total'] : 0,
      );
    }
    if (subCapId === 'workflowReliability') {
      return getWorkflowRecommendation(
        typeof r0['successRate'] === 'number' ? r0['successRate'] : 0,
        typeof r0['total'] === 'number' ? r0['total'] : 0,
        typeof r0['failed'] === 'number' ? r0['failed'] : 0,
      );
    }
  }

  if (domainId === 'foundation') {
    if (subCapId === 'oaCoverage') {
      return getCoverageRecommendation(
        typeof r0['coveragePct'] === 'number' ? r0['coveragePct'] : 0,
        typeof r0['totalHosts'] === 'number' ? r0['totalHosts'] : 0,
        typeof r0['monitoredHosts'] === 'number' ? r0['monitoredHosts'] : 0,
      );
    }
    if (subCapId === 'tagging') {
      const tagged = records.filter((r) => r['dt.cost.costcenter'] !== null && r['dt.cost.costcenter'] !== undefined).length;
      return getTaggingRecommendation(records.length, tagged);
    }
    if (subCapId === 'serviceDetectionV2') {
      return getServiceDetectionRecommendation(
        typeof r0['yesServiceDetectionv2'] === 'number' ? r0['yesServiceDetectionv2'] : 0,
        typeof r0['noServiceDetectionv2'] === 'number' ? r0['noServiceDetectionv2'] : 0,
      );
    }
  }

  if (domainId === 'costOptimisation') {
    if (subCapId === 'consumption') {
      const top = records[0] ?? {};
      return getConsumptionRecommendation(
        typeof top['event.type'] === 'string' ? top['event.type'] : 'Unknown',
        typeof top['billable_usage'] === 'number' ? top['billable_usage'] : 0,
        typeof top['usage_unit'] === 'string' ? top['usage_unit'] : '',
      );
    }
    if (subCapId === 'queryUsage') {
      const totals = records.reduce<{ source: number; appCtx: number; count: number }>(
        (acc, r) => ({
          source: acc.source + (typeof r['source_coverage_pct'] === 'number' ? r['source_coverage_pct'] : 0),
          appCtx: acc.appCtx + (typeof r['app_ctx_coverage_pct'] === 'number' ? r['app_ctx_coverage_pct'] : 0),
          count: acc.count + 1,
        }),
        { source: 0, appCtx: 0, count: 0 },
      );
      const count = totals.count || 1;
      return getQueryAttributionRecommendation(
        Math.round(totals.source / count),
        Math.round(totals.appCtx / count),
      );
    }
    if (subCapId === 'logIngest') {
      const top = records[0] ?? {};
      return getLogIngestRecommendation(
        typeof top['usage.bucket'] === 'string' ? top['usage.bucket'] : 'Default',
        typeof top['total_gib'] === 'number' ? top['total_gib'] : 0,
      );
    }
  }

  if (domainId === 'experienceSecurity') {
    if (subCapId === 'synthetic') {
      return getSyntheticRecommendation(typeof r0['count'] === 'number' ? r0['count'] : 0);
    }
    if (subCapId === 'vulnVolume') {
      return getVulnRecommendation(typeof r0['vulnTotal'] === 'number' ? r0['vulnTotal'] : 0);
    }
    if (subCapId === 'runtimeProtection') {
      return getRuntimeProtectionRecommendation(typeof r0['runtimeEvents'] === 'number' ? r0['runtimeEvents'] : 0);
    }
  }

  return 'No recommendation available for this signal.';
}

interface DetailScreenProps {
  domain: string;
  subCapabilityId: string;
}

export const DetailScreen = ({ domain, subCapabilityId }: DetailScreenProps) => {
  const { goHome, goDomain } = useNav();
  const subCap = findSubCap(domain, subCapabilityId);
  const domainName = getDomainName(domain);
  const appLink = APP_LINKS[domain] ?? null;

  const { data, isLoading, isError, refetch } = useDqlQuery(
    { body: { query: subCap?.dql ?? '' } },
    { autoFetch: false, autoFetchOnUpdate: false },
  );

  useEffect(() => {
    if (subCap?.dql) refetch();
  }, [subCap?.dql]);

  const records = useMemo(() => {
    if (!data?.records) return [];
    return data.records.filter(Boolean) as Record<string, unknown>[];
  }, [data]);

  const primaryValue = useMemo(() => {
    if (!records.length || !subCap) return null;
    const raw = records[0][subCap.primaryMetricField];
    if (typeof raw === 'number') return Math.round(raw * 10) / 10;
    return null;
  }, [records, subCap]);

  const tableColumns = useMemo(() => {
    if (!records.length) return [];
    return Object.keys(records[0]).map((key) => ({
      id: key,
      Header: key,
      accessor: key,
      Cell: ({ value }: { value: unknown }) =>
        value === null || value === undefined ? '—' : String(value),
    }));
  }, [records]);

  const recommendation = useMemo(() => {
    if (!records.length || !subCap) return '';
    return buildRecommendation(domain, subCapabilityId, records);
  }, [records, domain, subCapabilityId, subCap]);

  const [showDql, setShowDql] = useState(false);

  if (!subCap) {
    return (
      <div style={{ padding: 'var(--dt-space-500)' }}>
        <Text>Sub-capability not found.</Text>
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
        <Breadcrumbs.Item as="button" onClick={() => goDomain(domain)}>
          {domainName}
        </Breadcrumbs.Item>
        <Breadcrumbs.Item>{subCap.name}</Breadcrumbs.Item>
      </Breadcrumbs>

      <Flex flexDirection="column" gap={24}>
        {/* Signal panel */}
        <div
          style={{
            background: 'var(--dt-color-surface-raised)',
            border: '1px solid var(--dt-color-border-default)',
            borderRadius: 'var(--dt-border-radius-medium)',
            padding: 'var(--dt-space-500)',
          }}
        >
          <Text style={{ color: 'var(--dt-color-text-reduced-emphasis)', fontSize: '12px', marginBottom: '4px' }}>
            {subCap.primaryMetricLabel}
          </Text>
          {isLoading && <SkeletonText />}
          {isError && !isLoading && (
            <EmptyState>
              <EmptyState.VisualPreset context="query" type="something-wrong" />
              <EmptyState.Title>Query failed</EmptyState.Title>
              <EmptyState.Details>Could not load signal data from your tenant.</EmptyState.Details>
            </EmptyState>
          )}
          {!isLoading && !isError && (
            <Heading level={1} as="h2">
              {primaryValue !== null
                ? `${primaryValue}${subCap.primaryMetricUnit ? ` ${subCap.primaryMetricUnit}` : ''}`
                : '—'}
            </Heading>
          )}
        </div>

        {/* Breakdown table */}
        {!isLoading && !isError && records.length > 0 && tableColumns.length > 0 && (
          <div
            style={{
              background: 'var(--dt-color-surface-raised)',
              border: '1px solid var(--dt-color-border-default)',
              borderRadius: 'var(--dt-border-radius-medium)',
              padding: 'var(--dt-space-400)',
            }}
          >
            <Heading level={5} as="h3" style={{ marginBottom: 'var(--dt-space-300)' }}>
              Breakdown
            </Heading>
            <DataTable data={records} columns={tableColumns} fullWidth />
          </div>
        )}

        {!isLoading && !isError && records.length === 0 && (
          <EmptyState>
            <EmptyState.VisualPreset context="query" type="no-result" />
            <EmptyState.Title>No data</EmptyState.Title>
            <EmptyState.Details>
              This query returned no records. The signal may not be applicable to your tenant configuration.
            </EmptyState.Details>
          </EmptyState>
        )}

        {/* Data source — collapsed by default */}
        <div>
          <Button
            variant="default"
            size="condensed"
            onClick={() => setShowDql((v) => !v)}
          >
            {showDql ? 'Hide data source' : 'Show data source'}
          </Button>
          {showDql && (
            <div
              style={{
                marginTop: 'var(--dt-space-200)',
                background: 'var(--dt-color-surface-raised)',
                border: '1px solid var(--dt-color-border-default)',
                borderRadius: 'var(--dt-border-radius-medium)',
                padding: 'var(--dt-space-400)',
              }}
            >
              <CodeSnippet language="sql" allowCopy>
                {subCap.dql.trim()}
              </CodeSnippet>
            </div>
          )}
        </div>

        {/* Assist panel */}
        {!isLoading && !isError && recommendation && (
          <AssistPanel recommendation={recommendation} />
        )}

        {/* Deep-dive panel */}
        {appLink && <DeepDivePanel appLink={appLink} />}
      </Flex>
    </div>
  );
};
