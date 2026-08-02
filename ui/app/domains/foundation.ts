import {
  DQL_OA_COVERAGE,
  DQL_TAGGING,
  DQL_SERVICE_DETECTION_V2,
  DQL_OA_VERSION,
  DQL_AG_VERSION,
  DQL_K8S_PRESENCE,
  DQL_HOST_GROUPS,
  DQL_TOPOLOGY_BREADTH,
} from '../config/queries';

export const FOUNDATION_DOMAIN = {
  id: 'foundation',
  name: 'Foundation',
  painStatement: 'Coverage gaps and configuration drift undermine the reliability of every signal you rely on.',
  subCapabilities: [
    {
      id: 'oaCoverage',
      name: 'OneAgent Coverage',
      category: 'Coverage',
      dql: DQL_OA_COVERAGE,
      primaryMetricField: 'coveragePct',
      primaryMetricLabel: 'Coverage',
      primaryMetricUnit: '%',
    },
    {
      id: 'tagging',
      name: 'Tagging & Cost Attribution',
      category: 'Governance',
      dql: DQL_TAGGING,
      primaryMetricField: 'name',
      primaryMetricLabel: 'Tagged hosts',
      primaryMetricUnit: '',
    },
    {
      id: 'serviceDetectionV2',
      name: 'Service Detection V2',
      category: 'Configuration',
      dql: DQL_SERVICE_DETECTION_V2,
      primaryMetricField: 'yesServiceDetectionv2',
      primaryMetricLabel: 'Services on V2',
      primaryMetricUnit: '',
    },
    {
      id: 'oaVersion',
      name: 'OneAgent Version Inventory',
      category: 'Versions',
      dql: DQL_OA_VERSION,
      primaryMetricField: 'dt.agent.module.version',
      primaryMetricLabel: 'Agents',
      primaryMetricUnit: '',
    },
    {
      id: 'k8sPresence',
      name: 'Cloud & Kubernetes Presence',
      category: 'Coverage',
      dql: DQL_K8S_PRESENCE,
      primaryMetricField: 'k8sClusters',
      primaryMetricLabel: 'K8s clusters',
      primaryMetricUnit: '',
    },
    {
      id: 'topologyBreadth',
      name: 'Smartscape Topology Breadth',
      category: 'Coverage',
      dql: DQL_TOPOLOGY_BREADTH,
      primaryMetricField: 'total',
      primaryMetricLabel: 'Topology nodes',
      primaryMetricUnit: '',
    },
  ],
};

export function getCoverageRecommendation(coveragePct: number, totalHosts: number, monitoredHosts: number): string {
  const unmonitored = totalHosts - monitoredHosts;
  if (coveragePct < 70) {
    return `Only ${coveragePct}% of your ${totalHosts} hosts are monitored by OneAgent — ${unmonitored} hosts are invisible to Dynatrace. Problems originating in unmonitored infrastructure will appear as unexplained symptoms rather than root causes. Prioritise deploying OneAgent to production hosts first.`;
  }
  if (coveragePct < 90) {
    return `Coverage is at ${coveragePct}% across ${totalHosts} hosts, with ${unmonitored} hosts still unmonitored. You're close to full visibility — identify the remaining hosts and whether they require a different deployment method (e.g. cloud-native or container-based deployment).`;
  }
  return `OneAgent coverage is strong at ${coveragePct}% across ${totalHosts} hosts. Maintain this by automating OneAgent deployment as part of your infrastructure provisioning pipeline.`;
}

export function getTaggingRecommendation(totalHosts: number, taggedHosts: number): string {
  const taggedPct = totalHosts > 0 ? Math.round((taggedHosts / totalHosts) * 100) : 0;
  if (taggedPct < 50) {
    return `Only ${taggedPct}% of hosts have environment tags or cost-centre attribution. Without consistent tagging, cost allocation reports and environment-scoped alerts will be unreliable. Start with a tagging policy that covers at minimum: environment, cost-centre, and product.`;
  }
  if (taggedPct < 80) {
    return `Tagging coverage is at ${taggedPct}%. The remaining untagged hosts will appear as unattributed cost in billing reports. Automate tag propagation through your provisioning toolchain to close the gap.`;
  }
  return `Tagging discipline is strong at ${taggedPct}%. Review periodically to ensure new hosts are tagged at provisioning time.`;
}

export function getServiceDetectionRecommendation(v2Count: number, v1Count: number): string {
  const total = v2Count + v1Count;
  if (v2Count === 0) {
    return `None of your ${total} services are using Service Detection V2. V2 provides more accurate service identification and better topology mapping. Migrating your highest-traffic services first will yield the most visibility improvement.`;
  }
  if (v1Count > 0) {
    return `${v2Count} of ${total} services use Service Detection V2. The remaining ${v1Count} services on V1 may show less accurate root cause analysis. Plan migration of V1 services to V2 in your next maintenance window.`;
  }
  return `All ${v2Count} services are on Service Detection V2. Your service topology is using the most accurate detection engine available.`;
}

// Exported to satisfy domain file contract but not directly used — keep for tree-shaking compatibility
export { DQL_AG_VERSION, DQL_HOST_GROUPS };
