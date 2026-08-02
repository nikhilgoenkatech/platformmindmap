import { DQL_SYNTHETIC, DQL_VULN_VOLUME, DQL_VULN_SEVERITY, DQL_RUNTIME_PROTECTION } from '../config/queries';

export const EXPERIENCE_SECURITY_DOMAIN = {
  id: 'experienceSecurity',
  name: 'Experience & Security',
  painStatement: 'Poor digital experience signals and undetected vulnerabilities create blind spots in production.',
  subCapabilities: [
    {
      id: 'synthetic',
      name: 'Synthetic Coverage',
      category: 'Digital Experience',
      dql: DQL_SYNTHETIC,
      primaryMetricField: 'count',
      primaryMetricLabel: 'Synthetic executions',
      primaryMetricUnit: '',
    },
    {
      id: 'vulnVolume',
      name: 'Vulnerability Volume',
      category: 'Security',
      dql: DQL_VULN_VOLUME,
      primaryMetricField: 'vulnTotal',
      primaryMetricLabel: 'Vulnerabilities',
      primaryMetricUnit: '',
    },
    {
      id: 'runtimeProtection',
      name: 'Runtime Protection',
      category: 'Security',
      dql: DQL_RUNTIME_PROTECTION,
      primaryMetricField: 'runtimeEvents',
      primaryMetricLabel: 'Runtime events',
      primaryMetricUnit: '',
    },
    {
      id: 'vulnSeverity',
      name: 'Vulnerability Severity Breakdown',
      category: 'Security',
      dql: DQL_VULN_SEVERITY,
      primaryMetricField: 'total',
      primaryMetricLabel: 'By severity',
      primaryMetricUnit: '',
    },
  ],
};

export function getSyntheticRecommendation(count: number): string {
  if (count === 0) {
    return `No synthetic monitor executions detected in the last 7 days. Synthetic monitoring is your only way to proactively detect availability and performance issues before real users experience them. Start with HTTP monitors for your top 5 critical endpoints.`;
  }
  if (count < 10) {
    return `Only ${count} synthetic monitor executions recorded in 7 days — this suggests limited synthetic coverage. Expand monitoring to cover your most business-critical user journeys and APIs to improve proactive detection.`;
  }
  return `${count} synthetic executions recorded in the last 7 days — good coverage signal. Review which journeys are covered and identify any gaps in critical user flows not yet monitored.`;
}

export function getVulnRecommendation(vulnTotal: number): string {
  if (vulnTotal === 0) {
    return `No vulnerability state reports in the last 7 days. Confirm that Application Security is enabled for your monitored services to ensure vulnerabilities are being tracked.`;
  }
  return `${vulnTotal} vulnerability state reports recorded in the last 7 days. Review the severity breakdown to prioritise critical and high-severity vulnerabilities for immediate remediation.`;
}

export function getRuntimeProtectionRecommendation(runtimeEvents: number): string {
  if (runtimeEvents === 0) {
    return `No Runtime Vulnerability Analytics events detected. Runtime protection provides real-time detection of active exploits in production. Ensure Runtime Vulnerability Analytics is enabled for your highest-risk services.`;
  }
  return `${runtimeEvents} runtime protection events recorded in the last 7 days. Review these events for any active attack attempts and confirm that your protection policy is configured to block or alert on critical exploits.`;
}
