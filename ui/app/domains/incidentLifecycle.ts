import {
  DQL_RESOLUTION_TIME,
  DQL_RESOLUTION_TIME_BY_CATEGORY,
  DQL_AI_CONTEXT,
  DQL_WORKFLOW_RELIABILITY,
} from '../config/queries';

export const INCIDENT_LIFECYCLE_DOMAIN = {
  id: 'incidentLifecycle',
  name: 'Incident Lifecycle',
  painStatement: 'Problems take too long to detect, diagnose, and resolve — costing your teams hours.',
  subCapabilities: [
    {
      id: 'resolutionTime',
      name: 'Overall Resolution Time',
      category: 'MTTR',
      dql: DQL_RESOLUTION_TIME,
      primaryMetricField: 'avgDurationMin',
      primaryMetricLabel: 'Avg resolution time',
      primaryMetricUnit: 'min',
    },
    {
      id: 'aiContext',
      name: 'AI-Assisted Context',
      category: 'Root Cause',
      dql: DQL_AI_CONTEXT,
      primaryMetricField: 'rootCauseRate',
      primaryMetricLabel: 'Root cause rate',
      primaryMetricUnit: '%',
    },
    {
      id: 'workflowReliability',
      name: 'Workflow Execution Reliability',
      category: 'Automation',
      dql: DQL_WORKFLOW_RELIABILITY,
      primaryMetricField: 'successRate',
      primaryMetricLabel: 'Workflow success rate',
      primaryMetricUnit: '%',
    },
    {
      id: 'resolutionByCategory',
      name: 'Resolution Time by Category',
      category: 'MTTR Breakdown',
      dql: DQL_RESOLUTION_TIME_BY_CATEGORY,
      primaryMetricField: 'avgDurationMin',
      primaryMetricLabel: 'Avg resolution time',
      primaryMetricUnit: 'min',
    },
  ],
};

export function getResolutionTimeRecommendation(avgDurationMin: number, total: number): string {
  if (avgDurationMin > 180) {
    return `Your average problem resolution time is ${avgDurationMin} minutes across ${total} problems in the last 30 days. Problems taking over 3 hours to close typically indicate missing root cause context or unowned incidents. Check which categories (see breakdown below) are driving this — automation and toolchain integration are the fastest levers.`;
  }
  if (avgDurationMin > 60) {
    return `Average resolution time is ${avgDurationMin} minutes — above the 60-minute benchmark for well-instrumented tenants. Review your workflow execution reliability and toolchain integration to find where time is being lost.`;
  }
  return `Resolution time of ${avgDurationMin} minutes is within a healthy range. Monitor the trend — any increase over the next 30 days warrants investigation into new service onboarding or alerting configuration changes.`;
}

export function getAIContextRecommendation(rootCauseRate: number, userContextRate: number, total: number): string {
  const withoutRootCause = Math.round(total * (1 - rootCauseRate / 100));
  if (rootCauseRate < 50) {
    return `Davis identified a root cause entity in only ${rootCauseRate}% of your ${total} problems. ${withoutRootCause} problems had no root cause pinpointed — these are the ones that take longest to resolve. Improving topology coverage and service detection will directly increase this rate.`;
  }
  if (userContextRate < 40) {
    return `Root cause identification is solid at ${rootCauseRate}%, but only ${userContextRate}% of problems have user impact context. Enabling RUM and connecting user sessions to backend problems will give your team faster triage signal.`;
  }
  return `Strong AI context coverage — ${rootCauseRate}% root cause rate and ${userContextRate}% user impact context. Your team has the information needed for fast resolution.`;
}

export function getWorkflowRecommendation(successRate: number, total: number, failed: number): string {
  if (total === 0) {
    return `No workflow executions detected in the last 30 days. Automating even one repetitive remediation action — like restarting a service or creating an incident ticket — can significantly reduce MTTR without any manual effort.`;
  }
  if (successRate < 70) {
    return `${failed} of your ${total} workflow executions failed in the last 30 days (${100 - successRate}% failure rate). Failing workflows may be leaving incidents unresolved automatically. Review the error state in Workflows for the most frequently failing automation.`;
  }
  return `Workflow reliability is healthy at ${successRate}% success across ${total} executions. Consider expanding automation coverage to problem categories not yet covered.`;
}
