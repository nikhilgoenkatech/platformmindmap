import {
  DQL_RESOLUTION_TIME,
  DQL_AI_CONTEXT,
  DQL_RCA_BY_CATEGORY,
  DQL_WORKFLOW_RELIABILITY,
  DQL_RESOLUTION_TIME_BY_CATEGORY,
  DQL_OA_COVERAGE,
  DQL_TAGGING,
  DQL_SERVICE_DETECTION_V2,
  DQL_K8S_PRESENCE,
  DQL_TOPOLOGY_BREADTH,
  DQL_CONSUMPTION,
  DQL_QUERY_USAGE,
  DQL_LOG_INGEST,
  DQL_SYNTHETIC,
  DQL_VULN_VOLUME,
  DQL_VULN_SEVERITY,
  DQL_RUNTIME_PROTECTION,
} from './queries';
import { APP_LINKS } from './appLinks';

type Records = Record<string, unknown>[];

// ── safe field accessors ─────────────────────────────────────────────────────
const num = (records: Records, field: string, fb = 0): number => {
  if (!records.length) return fb;
  const v = records[0][field];
  return typeof v === 'number' ? v : fb;
};
const str = (records: Records, field: string, fb = ''): string => {
  if (!records.length) return fb;
  const v = records[0][field];
  return typeof v === 'string' ? v : fb;
};
const round1 = (x: number) => Math.round(x * 10) / 10;

// ── types ────────────────────────────────────────────────────────────────────
/** A single row in the per-category finding cards view */
export interface FindingCard {
  id: string;
  title: string;
  total: number;
  primaryLabel: string;
  primaryPercent: number;
  secondaryLabel: string;
  secondaryPercent: number;
}

export interface CheckFormatting {
  /** One-line summary for Level 1 mind-map node (no percentages) */
  formatNode: (records: Records) => string;
  /** Level 3 card: primary observed value + one-line detail.
   *  Optional: label (metric row label), percent (0–100 for progress bar). */
  formatCard: (records: Records) => { primary: string; detail: string; label?: string; percent?: number };
  /** Level 4 panel: 2-4 observed signal bullets (shown when formatFindingCards is absent) */
  formatSignals: (records: Records) => string[];
  /** Level 4 panel: per-category finding cards (replaces bullet points when present) */
  formatFindingCards?: (records: Records) => FindingCard[];
  /** Level 4 panel: suggested remedy paragraph */
  formatRemedy: (records: Records) => string;
}

export interface DiagnosticCheck {
  id: string;
  title: string;
  /** Short sentence shown beneath the title on the Level 3 card */
  description?: string;
  category: string;
  dql: string;
  formatting: CheckFormatting;
  linkedApp?: { name: string; url: string; description: string };
}

export interface DomainWorkspaceConfig {
  id: string;
  name: string;
  context: string;
  painStatement: string;
  accentVar: string;
  /** Which check drives the Level 1 node summary */
  primaryCheckId: string;
  checks: DiagnosticCheck[];
}

// ── Incident Lifecycle ───────────────────────────────────────────────────────
const incidentChecks: DiagnosticCheck[] = [
  {
    id: 'resolutionTime',
    title: 'Overall Resolution Time',
    description: 'Average time from problem open to close across all problem types in the last 30 days.',
    category: 'MTTR',
    dql: DQL_RESOLUTION_TIME,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No closed problems in 30d';
        const mins = num(r, 'avgDurationMin');
        const total = num(r, 'total');
        return `avg ${Math.round(mins)} min · ${total} problems`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No closed problems in the last 30 days', label: 'Avg resolution' };
        const mins = num(r, 'avgDurationMin');
        const total = num(r, 'total');
        return {
          primary: `${Math.round(mins)} min`,
          detail: `Average across ${total} closed problems`,
          label: 'Avg resolution',
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No closed problems detected in the last 30 days'];
        const mins = num(r, 'avgDurationMin');
        const hours = num(r, 'avgDurationHours');
        const total = num(r, 'total');
        return [
          `${total} problems closed in the last 30 days`,
          `Average time to resolution: ${Math.round(mins)} minutes (${round1(hours)} hours)`,
          mins > 180
            ? 'Problems averaging over 3 hours suggest missing root cause context or absent ownership'
            : 'Resolution time is within typical range for instrumented tenants',
        ];
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No closed problems to analyse. Confirm problem detection is active.';
        const mins = num(r, 'avgDurationMin');
        if (mins > 180)
          return 'Review workflow execution reliability and MTTR breakdown by category. Automation and toolchain integrations are the fastest levers for reducing resolution time at scale.';
        if (mins > 60)
          return 'Review alerting profiles and root cause coverage. Improving Davis AI context through better topology coverage will reduce investigation time.';
        return 'Resolution time is within a healthy range. Monitor the 30-day trend as new services are onboarded — MTTR tends to climb during rapid growth periods.';
      },
    },
  },
  {
    id: 'aiContext',
    title: 'Root Cause Identification',
    description: 'Root cause & user context coverage by problem category — sorted worst-first to surface where Davis AI needs more topology context.',
    category: 'AI Context',
    dql: DQL_RCA_BY_CATEGORY,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No problem data';
        const total = r.reduce((s, row) => s + (typeof row['total'] === 'number' ? row['total'] : 0), 0);
        if (total === 0) return 'No problems in 30 days';
        const withRC = r.reduce((s, row) => s + (typeof row['withRootCause'] === 'number' ? row['withRootCause'] : 0), 0);
        return `${withRC} of ${total} with root cause`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No problems to analyse', label: 'RCA pinpointed' };
        const total = r.reduce((s, row) => s + (typeof row['total'] === 'number' ? row['total'] : 0), 0);
        if (total === 0) return { primary: 'No problems', detail: 'No problems detected in 30 days', label: 'RCA pinpointed', percent: 100 };
        const withRC = r.reduce((s, row) => s + (typeof row['withRootCause'] === 'number' ? row['withRootCause'] : 0), 0);
        const percent = Math.round((withRC / total) * 100);
        return {
          primary: `${percent}%`,
          detail: `${withRC} of ${total} problems had root cause identified`,
          label: 'RCA pinpointed',
          percent,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No problem data available'];
        const total = r.reduce((s, row) => s + (typeof row['total'] === 'number' ? row['total'] : 0), 0);
        const withRC = r.reduce((s, row) => s + (typeof row['withRootCause'] === 'number' ? row['withRootCause'] : 0), 0);
        const withUser = r.reduce((s, row) => s + (typeof row['withUserImpact'] === 'number' ? row['withUserImpact'] : 0), 0);
        return [
          `${withRC} of ${total} problems had root cause entity pinpointed`,
          `${withUser} of ${total} problems included user impact context`,
          `${total - withRC} problems resolved without a root cause entity identified`,
        ];
      },
      formatFindingCards: (r): FindingCard[] => {
        if (!r.length) return [];
        return r.map((row) => ({
          id: typeof row['event.category'] === 'string' ? row['event.category'] : 'UNKNOWN',
          title: typeof row['event.category'] === 'string' ? row['event.category'] : 'Unknown',
          total: typeof row['total'] === 'number' ? row['total'] : 0,
          primaryLabel: 'Root cause',
          primaryPercent: typeof row['rootCauseRate'] === 'number' ? row['rootCauseRate'] : 0,
          secondaryLabel: 'User context',
          secondaryPercent: typeof row['userContextRate'] === 'number' ? row['userContextRate'] : 0,
        }));
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No problem data to analyse.';
        const total = r.reduce((s, row) => s + (typeof row['total'] === 'number' ? row['total'] : 0), 0);
        const withRC = r.reduce((s, row) => s + (typeof row['withRootCause'] === 'number' ? row['withRootCause'] : 0), 0);
        const withUser = r.reduce((s, row) => s + (typeof row['withUserImpact'] === 'number' ? row['withUserImpact'] : 0), 0);
        if (total > 0 && withRC / total < 0.5)
          return 'More than half your problems have no root cause entity. Improving topology coverage and service detection gives Davis AI more graph to traverse — meaning faster, more accurate pinpointing.';
        if (total > 0 && withUser / total < 0.4)
          return 'Root cause identification is solid. Enable RUM and connect user sessions to backend problems to add user impact context — this is the fastest way to improve triage speed.';
        return 'Strong AI context coverage. Maintain topology discipline as new services are onboarded so Davis AI can keep tracing causality effectively.';
      },
    },
  },
  {
    id: 'workflowReliability',
    title: 'Workflow Execution Reliability',
    description: 'Success rate of automated workflows triggered by problems — failures leave incidents unhandled.',
    category: 'Automation',
    dql: DQL_WORKFLOW_RELIABILITY,
    formatting: {
      formatNode: (r) => {
        if (!r.length || num(r, 'total') === 0) return '0 workflows triggered';
        const successful = num(r, 'successful');
        const total = num(r, 'total');
        return `${successful} of ${total} workflows succeeded`;
      },
      formatCard: (r) => {
        const total = !r.length ? 0 : num(r, 'total');
        if (total === 0) return { primary: '0 executions', detail: 'No automated workflows triggered in 30 days', label: 'Success rate' };
        const successful = num(r, 'successful');
        const percent = Math.round((successful / total) * 100);
        return {
          primary: `${percent}%`,
          detail: `${successful} of ${total} executions completed successfully`,
          label: 'Success rate',
          percent,
        };
      },
      formatSignals: (r) => {
        if (!r.length || num(r, 'total') === 0)
          return ['No workflow executions detected in the last 30 days', 'No automated remediation is currently active'];
        const total = num(r, 'total');
        const successful = num(r, 'successful');
        const failed = num(r, 'failed');
        return [
          `${total} workflow executions in the last 30 days`,
          `${successful} completed successfully`,
          failed > 0 ? `${failed} executions failed — these may be leaving incidents unhandled` : 'No execution failures detected',
        ];
      },
      formatRemedy: (r) => {
        const total = !r.length ? 0 : num(r, 'total');
        if (total === 0)
          return 'Automate at least one repetitive remediation action — restarting a service, creating an incident ticket — to reduce MTTR without manual intervention.';
        const failed = num(r, 'failed');
        if (failed > 0)
          return `${failed} workflows are failing. Open the Workflows app and check error states for the most frequently failing automations — often a single misconfigured step causes repeated failures.`;
        return 'Automation coverage is healthy. Expand to problem categories not yet covered by workflows to reduce MTTR for those segments.';
      },
    },
    linkedApp: APP_LINKS.incidentLifecycle ?? undefined,
  },
  {
    id: 'resolutionByCategory',
    title: 'MTTR by Problem Category',
    description: 'Slowest-resolving problem category — reveals where automation or root cause context is weakest.',
    category: 'MTTR Breakdown',
    dql: DQL_RESOLUTION_TIME_BY_CATEGORY,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No breakdown data';
        const top = str(r, 'event.category', 'Unknown');
        const mins = num(r, 'avgDurationMin');
        return `Top: ${top} (${Math.round(mins)} min)`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No closed problems in 30 days', label: 'Slowest category' };
        const category = str(r, 'event.category', 'Unknown');
        const mins = num(r, 'avgDurationMin');
        const total = num(r, 'total');
        return {
          primary: `${Math.round(mins)} min`,
          detail: `Longest: ${category} (${total} problems)`,
          label: 'Slowest category',
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No category breakdown available'];
        return r.slice(0, 4).map((row) => {
          const cat = typeof row['event.category'] === 'string' ? row['event.category'] : 'Unknown';
          const mins = typeof row['avgDurationMin'] === 'number' ? Math.round(row['avgDurationMin']) : 0;
          const total = typeof row['total'] === 'number' ? row['total'] : 0;
          return `${cat}: ${mins} min avg across ${total} problems`;
        });
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No category data to analyse.';
        const top = str(r, 'event.category', 'Unknown');
        const mins = num(r, 'avgDurationMin');
        return `The "${top}" category has the longest average resolution time at ${Math.round(mins)} minutes. Investigate whether this category has sufficient automation, alerting sensitivity, or topology coverage to support faster resolution.`;
      },
    },
  },
];

// ── Foundation ───────────────────────────────────────────────────────────────
const foundationChecks: DiagnosticCheck[] = [
  {
    id: 'oaCoverage',
    title: 'OneAgent Coverage',
    description: 'Hosts with OneAgent installed as a % of total host inventory — gaps become root cause blind spots.',
    category: 'Coverage',
    dql: DQL_OA_COVERAGE,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No host data';
        const total = num(r, 'totalHosts');
        if (total === 0) return 'No hosts in inventory';
        const monitored = num(r, 'monitoredHosts');
        return `${monitored} of ${total} hosts monitored`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'Could not query host inventory', label: 'Hosts monitored' };
        const monitored = num(r, 'monitoredHosts');
        const total = num(r, 'totalHosts');
        const unmonitored = total - monitored;
        const percent = total > 0 ? Math.round((monitored / total) * 100) : 0;
        return {
          primary: `${percent}%`,
          detail: unmonitored > 0 ? `${unmonitored} of ${total} hosts have no OneAgent` : 'All hosts monitored',
          label: 'Hosts monitored',
          percent,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['Could not query host inventory'];
        const monitored = num(r, 'monitoredHosts');
        const total = num(r, 'totalHosts');
        const unmonitored = total - monitored;
        return [
          `${total} hosts in entity inventory`,
          `${monitored} hosts have OneAgent installed and reporting`,
          unmonitored > 0
            ? `${unmonitored} hosts are visible but unmonitored — blind spots for root cause analysis`
            : 'No unmonitored hosts detected',
        ];
      },
      formatRemedy: (r) => {
        if (!r.length) return 'Could not query host inventory.';
        const monitored = num(r, 'monitoredHosts');
        const total = num(r, 'totalHosts');
        const unmonitored = total - monitored;
        if (unmonitored > total * 0.3)
          return `${unmonitored} hosts are unmonitored — problems originating there will appear as unexplained symptoms rather than root causes. Prioritise production hosts, then automate OneAgent deployment through your infrastructure provisioning pipeline.`;
        if (unmonitored > 0)
          return `${unmonitored} unmonitored hosts remain. Identify whether they need a different deployment method (cloud-native or container-based) and close the gap.`;
        return 'OneAgent coverage is complete. Maintain this by automating deployment as part of host provisioning.';
      },
    },
  },
  {
    id: 'tagging',
    title: 'Tagging & Cost Attribution',
    description: 'Hosts with dt.cost.costcenter tags — untagged hosts cannot be allocated to a team or budget.',
    category: 'Governance',
    dql: DQL_TAGGING,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No hosts found';
        const tagged = r.filter((row) => row['dt.cost.costcenter'] !== null && row['dt.cost.costcenter'] !== undefined).length;
        return `${tagged} of ${r.length} hosts tagged`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No hosts in inventory', label: 'Cost-centre tagged' };
        const tagged = r.filter((row) => row['dt.cost.costcenter'] !== null && row['dt.cost.costcenter'] !== undefined).length;
        const untagged = r.length - tagged;
        const percent = r.length > 0 ? Math.round((tagged / r.length) * 100) : 0;
        return {
          primary: `${percent}%`,
          detail: untagged > 0 ? `${untagged} of ${r.length} hosts untagged` : 'All hosts have cost-centre tags',
          label: 'Cost-centre tagged',
          percent,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No hosts found in inventory'];
        const tagged = r.filter((row) => row['dt.cost.costcenter'] !== null && row['dt.cost.costcenter'] !== undefined).length;
        const envTagged = r.filter((row) => row['tags:environment'] !== null && row['tags:environment'] !== undefined).length;
        return [
          `${r.length} hosts in entity inventory`,
          `${tagged} hosts have a cost-centre tag (dt.cost.costcenter)`,
          `${envTagged} hosts have an environment tag`,
          `${r.length - tagged} hosts have no cost attribution — these appear as unattributed in billing reports`,
        ];
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No host inventory data to analyse.';
        const tagged = r.filter((row) => row['dt.cost.costcenter'] !== null && row['dt.cost.costcenter'] !== undefined).length;
        const untagged = r.length - tagged;
        if (untagged > r.length * 0.5)
          return 'Fewer than half your hosts have cost attribution. Start with a tagging policy covering at minimum: environment, cost-centre, and product. Automate tag propagation through your provisioning toolchain.';
        if (untagged > 0)
          return `${untagged} hosts still lack cost-centre tags. Automate tag propagation to ensure new hosts are tagged at provisioning time.`;
        return 'Tagging discipline is strong. Review periodically to ensure new hosts inherit the tagging policy.';
      },
    },
  },
  {
    id: 'serviceDetectionV2',
    title: 'Service Detection V2',
    description: 'Services migrated to V2 detection — V1 services produce less accurate topology and root cause.',
    category: 'Configuration',
    dql: DQL_SERVICE_DETECTION_V2,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No service data';
        const v2 = num(r, 'yesServiceDetectionv2');
        const v1 = num(r, 'noServiceDetectionv2');
        const total = v1 + v2;
        if (total === 0) return 'No services in inventory';
        return `${v2} of ${total} services on V2`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No services in inventory', label: 'Services on V2' };
        const v2 = num(r, 'yesServiceDetectionv2');
        const v1 = num(r, 'noServiceDetectionv2');
        const total = v1 + v2;
        const percent = total > 0 ? Math.round((v2 / total) * 100) : 0;
        return {
          primary: `${percent}%`,
          detail: `${v2} of ${total} services using V2 engine`,
          label: 'Services on V2',
          percent,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No service inventory data'];
        const v2 = num(r, 'yesServiceDetectionv2');
        const v1 = num(r, 'noServiceDetectionv2');
        return [
          `${v2 + v1} total services in inventory`,
          `${v2} services use Service Detection V2 (more accurate topology)`,
          v1 > 0 ? `${v1} services are still on V1 — these may show less accurate root cause` : 'All services on V2',
        ];
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No service data to analyse.';
        const v2 = num(r, 'yesServiceDetectionv2');
        const v1 = num(r, 'noServiceDetectionv2');
        if (v2 === 0)
          return 'No services are using V2 detection. V2 provides more accurate service identification and better topology mapping. Migrate your highest-traffic services first for the biggest visibility gain.';
        if (v1 > 0)
          return `${v1} services remain on V1. Plan migration in your next maintenance window — V1 services show less precise root cause analysis.`;
        return 'All services use Service Detection V2. Your topology is built on the most accurate detection engine available.';
      },
    },
  },
  {
    id: 'k8sPresence',
    title: 'Kubernetes & Cloud Presence',
    description: 'Kubernetes clusters visible to Dynatrace — gaps here mean container workloads have no root cause coverage.',
    category: 'Coverage',
    dql: DQL_K8S_PRESENCE,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No K8s data';
        const clusters = num(r, 'k8sClusters');
        return clusters === 0 ? 'No K8s clusters detected' : `${clusters} K8s cluster${clusters !== 1 ? 's' : ''}`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'Could not query Kubernetes presence' };
        const clusters = num(r, 'k8sClusters');
        return {
          primary: clusters === 0 ? 'No clusters' : `${clusters} cluster${clusters !== 1 ? 's' : ''}`,
          detail: clusters === 0 ? 'No Kubernetes clusters detected' : 'Kubernetes clusters visible to Dynatrace',
        };
      },
      formatSignals: (r) => {
        const clusters = r.length ? num(r, 'k8sClusters') : 0;
        return [
          clusters === 0
            ? 'No Kubernetes clusters detected in Smartscape'
            : `${clusters} Kubernetes cluster${clusters !== 1 ? 's' : ''} visible in Smartscape`,
          clusters === 0
            ? 'If running Kubernetes workloads, deploy the Kubernetes Monitoring extension'
            : 'Kubernetes workloads are being monitored',
        ];
      },
      formatRemedy: (r) => {
        const clusters = r.length ? num(r, 'k8sClusters') : 0;
        if (clusters === 0)
          return 'No Kubernetes clusters detected. If your infrastructure includes Kubernetes workloads, deploy Dynatrace Operator or the cloud-native full-stack injection method.';
        return `${clusters} Kubernetes cluster${clusters !== 1 ? 's are' : ' is'} visible. Ensure all workload namespaces are instrumented — gaps in K8s monitoring create blind spots in root cause analysis.`;
      },
    },
  },
  {
    id: 'topologyBreadth',
    title: 'Smartscape Topology Breadth',
    description: 'Total entities in Smartscape — richer topology gives Davis AI more graph to trace root causes through.',
    category: 'Coverage',
    dql: DQL_TOPOLOGY_BREADTH,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No topology data';
        const total = num(r, 'total');
        const types = num(r, 'byType');
        return `${total} nodes · ${types} entity types`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'Could not query Smartscape topology' };
        const total = num(r, 'total');
        const types = num(r, 'byType');
        return {
          primary: `${total} topology nodes`,
          detail: `Across ${types} distinct entity types`,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['Could not query Smartscape topology'];
        const total = num(r, 'total');
        const types = num(r, 'byType');
        return [
          `${total} entities in Smartscape`,
          `${types} distinct entity types (hosts, services, processes, etc.)`,
          total < 50 ? 'Low topology breadth — may indicate limited instrumentation' : 'Topology breadth indicates active instrumentation',
        ];
      },
      formatRemedy: (r) => {
        if (!r.length) return 'Could not query topology.';
        const total = num(r, 'total');
        if (total < 20)
          return 'Very limited Smartscape topology. Davis AI relies on entity relationships to trace root causes — expand instrumentation coverage to build a richer topology graph.';
        return `${total} entities in Smartscape gives Davis AI a good graph to traverse. Maintain coverage as infrastructure scales.`;
      },
    },
  },
];

// ── Cost & Optimisation ──────────────────────────────────────────────────────
const costChecks: DiagnosticCheck[] = [
  {
    id: 'consumption',
    title: 'Consumption by Category',
    description: 'Top billable usage category in the last 7 days — first step in understanding where spend is concentrated.',
    category: 'Billing',
    dql: DQL_CONSUMPTION,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No billing events';
        const category = str(r, 'event.type', 'Unknown');
        const usage = num(r, 'billable_usage');
        const unit = str(r, 'usage_unit', '');
        return `Top: ${category.split(' ')[0]} · ${round1(usage)} ${unit}`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No billing events in 7 days' };
        const category = str(r, 'event.type', 'Unknown');
        const usage = num(r, 'billable_usage');
        const unit = str(r, 'usage_unit', '');
        return {
          primary: `${round1(usage)} ${unit}`,
          detail: `Top category: ${category}`,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No billing usage events detected in 7 days'];
        return r.slice(0, 4).map((row) => {
          const cat = typeof row['event.type'] === 'string' ? row['event.type'] : 'Unknown';
          const usage = typeof row['billable_usage'] === 'number' ? round1(row['billable_usage']) : 0;
          const unit = typeof row['usage_unit'] === 'string' ? row['usage_unit'] : '';
          return `${cat}: ${usage} ${unit}`;
        });
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No billing events detected. Confirm billing event forwarding is configured.';
        const category = str(r, 'event.type', 'Unknown');
        const usage = num(r, 'billable_usage');
        const unit = str(r, 'usage_unit', '');
        return `"${category}" is your top consumption category at ${round1(usage)} ${unit} over 7 days. Review which teams and applications drive this — cost attribution requires query source tagging to be effective. Use the Query Attribution check to see how well-attributed your spend is.`;
      },
    },
  },
  {
    id: 'queryUsage',
    title: 'Query Usage & Attribution',
    description: 'DQL query GiB billed in 7 days, and what % is traceable to a team via client.source metadata.',
    category: 'Query Cost',
    dql: DQL_QUERY_USAGE,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No query billing data';
        const totalGib = r.reduce((s, row) => s + (typeof row['total_gib'] === 'number' ? row['total_gib'] : 0), 0);
        return `${round1(totalGib)} GiB query usage in 7d`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No query billing events in 7 days' };
        const totalGib = r.reduce((s, row) => s + (typeof row['total_gib'] === 'number' ? row['total_gib'] : 0), 0);
        const withSource = r.reduce((s, row) => s + (typeof row['with_source_gib'] === 'number' ? row['with_source_gib'] : 0), 0);
        const unattributed = totalGib - withSource;
        return {
          primary: `${round1(totalGib)} GiB`,
          detail: unattributed > 0 ? `${round1(unattributed)} GiB has no source attribution` : 'All query usage is attributed',
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No query billing data found'];
        const totalGib = r.reduce((s, row) => s + (typeof row['total_gib'] === 'number' ? row['total_gib'] : 0), 0);
        const withSource = r.reduce((s, row) => s + (typeof row['with_source_gib'] === 'number' ? row['with_source_gib'] : 0), 0);
        const withApp = r.reduce((s, row) => s + (typeof row['with_app_ctx_gib'] === 'number' ? row['with_app_ctx_gib'] : 0), 0);
        return [
          `${round1(totalGib)} GiB total query data billed in 7 days`,
          `${round1(withSource)} GiB has source attribution (client.source)`,
          `${round1(withApp)} GiB has application context (client.application_context)`,
          `${round1(totalGib - withSource)} GiB is unattributed — cannot be allocated to teams`,
        ];
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No query usage data to analyse.';
        const totalGib = r.reduce((s, row) => s + (typeof row['total_gib'] === 'number' ? row['total_gib'] : 0), 0);
        const withSource = r.reduce((s, row) => s + (typeof row['with_source_gib'] === 'number' ? row['with_source_gib'] : 0), 0);
        const ratio = totalGib > 0 ? withSource / totalGib : 0;
        if (ratio < 0.5)
          return 'Less than half your query GiB has a source tag. Add client.source metadata to all DQL queries in apps and notebooks to enable team-level cost allocation.';
        if (ratio < 0.8)
          return 'Source attribution is partial. Also add client.application_context to tie query cost back to specific apps — this enables accurate chargeback reporting.';
        return 'Query attribution is strong. Maintain attribution discipline as new apps are onboarded.';
      },
    },
    linkedApp: APP_LINKS.costOptimisation ?? undefined,
  },
  {
    id: 'logIngest',
    title: 'Log Ingest by Bucket',
    description: 'Top log storage bucket by GiB ingested — where to focus filtering and retention policy changes.',
    category: 'Log Cost',
    dql: DQL_LOG_INGEST,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No log ingest data';
        const bucket = str(r, 'usage.bucket', 'Default');
        const gib = num(r, 'total_gib');
        return `Top bucket: ${bucket} (${round1(gib)} GiB)`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No log ingest billing events in 7 days' };
        const bucket = str(r, 'usage.bucket', 'Default');
        const gib = num(r, 'total_gib');
        return {
          primary: `${round1(gib)} GiB`,
          detail: `Top log bucket: ${bucket}`,
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No log ingest billing events in 7 days'];
        return r.slice(0, 3).map((row) => {
          const bucket = typeof row['usage.bucket'] === 'string' ? row['usage.bucket'] : 'Default';
          const gib = typeof row['total_gib'] === 'number' ? round1(row['total_gib']) : 0;
          return `${bucket}: ${gib} GiB in 7 days`;
        });
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No log ingest events detected. Confirm log forwarding is active and billing events are flowing.';
        const bucket = str(r, 'usage.bucket', 'Default');
        const gib = num(r, 'total_gib');
        return `"${bucket}" is your top log bucket at ${round1(gib)} GiB over 7 days. Review log filtering rules for this bucket — removing low-value log lines (debug, trace) before ingestion typically reduces volume significantly.`;
      },
    },
    linkedApp: APP_LINKS.costOptimisation ?? undefined,
  },
];

// ── Experience & Security ────────────────────────────────────────────────────
const expSecChecks: DiagnosticCheck[] = [
  {
    id: 'synthetic',
    title: 'Synthetic Coverage',
    description: 'Synthetic monitor executions in 7 days — zero executions means availability is only detected by real users.',
    category: 'Digital Experience',
    dql: DQL_SYNTHETIC,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No synthetic data';
        const count = num(r, 'count');
        return count === 0 ? 'No synthetic monitors active' : `${count} synthetic executions in 7d`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'Could not query synthetic events' };
        const count = num(r, 'count');
        return {
          primary: count === 0 ? '0 executions' : `${count} executions`,
          detail: count === 0 ? 'No synthetic monitors running in 7 days' : 'Synthetic monitor executions in the last 7 days',
        };
      },
      formatSignals: (r) => {
        const count = r.length ? num(r, 'count') : 0;
        return [
          count === 0
            ? 'No synthetic monitor executions detected in 7 days'
            : `${count} synthetic executions recorded across HTTP, browser, and clickpath monitors`,
          count === 0
            ? 'Without synthetics, availability issues are detected only when real users are impacted'
            : 'Synthetic monitoring is active — proactive availability detection is in place',
        ];
      },
      formatRemedy: (r) => {
        const count = r.length ? num(r, 'count') : 0;
        if (count === 0)
          return 'No synthetic monitors are running. Start with HTTP monitors for your 5 most critical endpoints — these are your earliest warning system for availability and performance degradation before users notice.';
        if (count < 10)
          return `Only ${count} executions in 7 days suggests limited coverage. Expand synthetic monitoring to cover your most business-critical user journeys and APIs.`;
        return `${count} synthetic executions indicate good proactive coverage. Review which journeys are monitored and identify gaps in critical user flows.`;
      },
    },
  },
  {
    id: 'vulnVolume',
    title: 'Vulnerability Volume',
    description: 'Total vulnerability state reports in 7 days — zero reports usually means AppSec is not enabled.',
    category: 'Security',
    dql: DQL_VULN_VOLUME,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No vulnerability data';
        const total = num(r, 'vulnTotal');
        return total === 0 ? 'No vulnerability reports' : `${total} vulnerability reports in 7d`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'Could not query security events' };
        const total = num(r, 'vulnTotal');
        return {
          primary: total === 0 ? '0 reports' : `${total} reports`,
          detail: 'Vulnerability state reports in the last 7 days',
        };
      },
      formatSignals: (r) => {
        const total = r.length ? num(r, 'vulnTotal') : 0;
        return [
          total === 0
            ? 'No vulnerability state reports in 7 days'
            : `${total} vulnerability state reports recorded in 7 days`,
          total === 0
            ? 'Confirm Application Security is enabled for monitored services'
            : 'Check the severity breakdown to prioritise remediation',
        ];
      },
      formatRemedy: (r) => {
        const total = r.length ? num(r, 'vulnTotal') : 0;
        if (total === 0)
          return 'No vulnerability reports detected. Confirm Application Security (AppSec) is enabled for your monitored services — without it, vulnerabilities are not tracked.';
        return `${total} vulnerability state reports recorded. Review the severity breakdown (see Severity Breakdown check) to prioritise critical and high-severity findings for immediate remediation.`;
      },
    },
  },
  {
    id: 'vulnSeverity',
    title: 'Vulnerability Severity Breakdown',
    description: 'Critical and high severity vulnerability counts — the subset that needs immediate remediation.',
    category: 'Security',
    dql: DQL_VULN_SEVERITY,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No severity data';
        const top = r[0];
        const level = typeof top['vulnerability.risk.level'] === 'string' ? top['vulnerability.risk.level'] : 'Unknown';
        const count = typeof top['total'] === 'number' ? top['total'] : 0;
        return `Top: ${level} (${count})`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'No vulnerability severity data' };
        const critical = r.find((row) => row['vulnerability.risk.level'] === 'CRITICAL');
        const critCount = critical && typeof critical['total'] === 'number' ? critical['total'] : 0;
        const high = r.find((row) => row['vulnerability.risk.level'] === 'HIGH');
        const highCount = high && typeof high['total'] === 'number' ? high['total'] : 0;
        return {
          primary: `${critCount} critical · ${highCount} high`,
          detail: 'Vulnerability severity in the last 7 days',
        };
      },
      formatSignals: (r) => {
        if (!r.length) return ['No severity breakdown available'];
        return r.map((row) => {
          const level = typeof row['vulnerability.risk.level'] === 'string' ? row['vulnerability.risk.level'] : 'Unknown';
          const count = typeof row['total'] === 'number' ? row['total'] : 0;
          return `${level}: ${count} vulnerability reports`;
        });
      },
      formatRemedy: (r) => {
        if (!r.length) return 'No vulnerability severity data to analyse.';
        const critical = r.find((row) => row['vulnerability.risk.level'] === 'CRITICAL');
        const critCount = critical && typeof critical['total'] === 'number' ? critical['total'] : 0;
        if (critCount > 0)
          return `${critCount} CRITICAL severity vulnerabilities detected. These should be the immediate focus — use the Vulnerability dashboard to identify affected services and assign remediation owners.`;
        return 'No critical vulnerabilities in the snapshot. Maintain patching cadence and monitor for new critical findings.';
      },
    },
  },
  {
    id: 'runtimeProtection',
    title: 'Runtime Protection',
    description: 'Runtime Vulnerability Analytics events in 7 days — active exploit detection in production services.',
    category: 'Security',
    dql: DQL_RUNTIME_PROTECTION,
    formatting: {
      formatNode: (r) => {
        if (!r.length) return 'No runtime events';
        const events = num(r, 'runtimeEvents');
        return events === 0 ? 'No runtime events detected' : `${events} runtime events in 7d`;
      },
      formatCard: (r) => {
        if (!r.length) return { primary: 'No data', detail: 'Could not query runtime protection events' };
        const events = num(r, 'runtimeEvents');
        return {
          primary: events === 0 ? '0 events' : `${events} events`,
          detail: 'Runtime Vulnerability Analytics events in 7 days',
        };
      },
      formatSignals: (r) => {
        const events = r.length ? num(r, 'runtimeEvents') : 0;
        return [
          events === 0
            ? 'No Runtime Vulnerability Analytics events in 7 days'
            : `${events} runtime protection events recorded in 7 days`,
          events === 0
            ? 'Ensure Runtime Vulnerability Analytics is enabled for highest-risk services'
            : 'Review events for active attack attempts in production',
        ];
      },
      formatRemedy: (r) => {
        const events = r.length ? num(r, 'runtimeEvents') : 0;
        if (events === 0)
          return 'No runtime protection events detected. Ensure Runtime Vulnerability Analytics is enabled for your highest-risk services — it provides real-time detection of active exploits in production.';
        return `${events} runtime protection events recorded. Review these for active attack attempts and confirm your protection policy is configured to block or alert on critical exploits.`;
      },
    },
  },
];

// ── Domain workspace configs ─────────────────────────────────────────────────
export const WORKSPACE_DOMAINS: DomainWorkspaceConfig[] = [
  {
    id: 'foundation',
    name: 'Foundation',
    context: 'Is the platform deployed correctly and generating clean signal?',
    painStatement: 'Coverage gaps and configuration drift undermine the reliability of every signal you rely on.',
    accentVar: 'var(--dt-colors-border-primary-accent, #464cce)',
    primaryCheckId: 'oaCoverage',
    checks: foundationChecks,
  },
  {
    id: 'incidentLifecycle',
    name: 'Incident Lifecycle',
    context: 'Are incidents detected fast, owned clearly, and resolved efficiently?',
    painStatement: 'Problems take too long to detect, diagnose, and resolve — costing your teams hours.',
    accentVar: 'var(--dt-colors-border-critical-accent, #bb0731)',
    primaryCheckId: 'resolutionTime',
    checks: incidentChecks,
    linkedApp: APP_LINKS.incidentLifecycle ?? undefined,
  } as DomainWorkspaceConfig & { linkedApp?: { name: string; url: string; description: string } },
  {
    id: 'costOptimisation',
    name: 'Cost & Optimisation',
    context: 'Is the customer getting maximum value per unit of Dynatrace spend?',
    painStatement: 'Costs are growing and it is unclear which teams or workloads are driving spend.',
    accentVar: 'var(--dt-colors-border-warning-accent, #855400)',
    primaryCheckId: 'consumption',
    checks: costChecks,
    linkedApp: APP_LINKS.costOptimisation ?? undefined,
  } as DomainWorkspaceConfig & { linkedApp?: { name: string; url: string; description: string } },
  {
    id: 'experienceSecurity',
    name: 'Experience & Security',
    context: 'Are customers experiencing the product well, and is the platform protected?',
    painStatement: 'Poor digital experience signals and undetected vulnerabilities create blind spots in production.',
    accentVar: 'var(--dt-colors-border-success-accent, #2d6761)',
    primaryCheckId: 'synthetic',
    checks: expSecChecks,
  },
  {
    id: 'platformAdoption',
    name: 'Platform Adoption',
    context: 'Are the right people using the platform, and are they coming back?',
    painStatement: 'Adoption breadth and depth determine whether investments translate into outcomes.',
    accentVar: 'var(--dt-colors-border-neutral-accent, #595a7d)',
    primaryCheckId: '',
    checks: [],
  },
  {
    id: 'governance',
    name: 'Governance',
    context: 'Is the platform operated safely, compliantly, and with the right skills?',
    painStatement: 'Without governance discipline, platforms drift into risk and technical debt.',
    accentVar: 'var(--dt-colors-text-neutral-default, #2f2f4f)',
    primaryCheckId: '',
    checks: [],
  },
];
