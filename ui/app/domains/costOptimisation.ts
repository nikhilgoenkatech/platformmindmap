import { DQL_CONSUMPTION, DQL_QUERY_USAGE, DQL_LOG_INGEST } from '../config/queries';

export const COST_OPTIMISATION_DOMAIN = {
  id: 'costOptimisation',
  name: 'Cost & Optimisation',
  painStatement: 'Dynatrace costs are growing and it is unclear which teams or workloads are driving spend.',
  subCapabilities: [
    {
      id: 'consumption',
      name: 'Consumption by Category',
      category: 'Billing',
      dql: DQL_CONSUMPTION,
      primaryMetricField: 'billable_usage',
      primaryMetricLabel: 'Billable usage',
      primaryMetricUnit: '',
    },
    {
      id: 'queryUsage',
      name: 'Query Usage & Attribution',
      category: 'Query Cost',
      dql: DQL_QUERY_USAGE,
      primaryMetricField: 'source_coverage_pct',
      primaryMetricLabel: 'Source attribution',
      primaryMetricUnit: '%',
    },
    {
      id: 'logIngest',
      name: 'Log Ingest by Bucket',
      category: 'Log Cost',
      dql: DQL_LOG_INGEST,
      primaryMetricField: 'total_gib',
      primaryMetricLabel: 'Log ingest',
      primaryMetricUnit: 'GiB',
    },
  ],
};

export function getConsumptionRecommendation(topCategory: string, topUsage: number, unit: string): string {
  return `Your highest consumption category is "${topCategory}" at ${topUsage.toFixed(1)} ${unit} over the last 7 days. Review which teams and applications are contributing to this category — cost attribution requires query source tagging to be effective. Use the Query Attribution sub-capability to see how well-attributed your query spend is.`;
}

export function getQueryAttributionRecommendation(sourceCoveragePct: number, appCtxCoveragePct: number): string {
  if (sourceCoveragePct < 50) {
    return `Only ${sourceCoveragePct}% of your query GiB has a source tag. Without source attribution, you cannot identify which teams or applications are driving query costs. Add client.source metadata to all DQL queries in your apps and notebooks.`;
  }
  if (appCtxCoveragePct < 40) {
    return `Source attribution is at ${sourceCoveragePct}%, but application context coverage is only ${appCtxCoveragePct}%. Application context lets you tie query cost back to specific apps. Add client.application_context to your DQL calls to improve chargeback accuracy.`;
  }
  return `Query attribution is strong — ${sourceCoveragePct}% source coverage and ${appCtxCoveragePct}% application context. You have the data needed to run accurate cost-per-team reports.`;
}

export function getLogIngestRecommendation(topBucket: string, topGib: number): string {
  if (topGib === 0) {
    return `No log ingest billing events detected in the last 7 days. Confirm that log forwarding is configured correctly and that logs are flowing to the expected buckets.`;
  }
  return `Your highest log ingest bucket is "${topBucket}" at ${topGib.toFixed(2)} GiB over 7 days. Review the log volume for this bucket and consider applying log filtering rules to reduce ingestion of low-value log lines before they enter Dynatrace.`;
}
