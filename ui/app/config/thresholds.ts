export const THRESHOLDS = {
  foundation: {
    coveragePct:        { green: 90, amber: 70 },
    taggedPct:          { green: 80, amber: 50 },
    serviceDetectionV2: { green: 1,  amber: 1  },
  },
  incidentLifecycle: {
    avgDurationMin:      { green: 60, amber: 180 },
    rootCauseRate:       { green: 75, amber: 50  },
    userContextRate:     { green: 60, amber: 30  },
    workflowSuccessRate: { green: 90, amber: 70  },
  },
  experienceSecurity: {
    syntheticCount:  { green: 10, amber: 1 },
    runtimeEvents:   { green: 1,  amber: 0 },
  },
  costOptimisation: {
    sourceCoveragePct: { green: 80, amber: 50 },
    appCtxCoveragePct: { green: 70, amber: 40 },
  },
} as const;

export type HealthColour = 'green' | 'amber' | 'red';

export function getHealthColour(
  value: number,
  thresholds: { green: number; amber: number },
  invertDirection = false,
): HealthColour {
  if (invertDirection) {
    if (value <= thresholds.green) return 'green';
    if (value <= thresholds.amber) return 'amber';
    return 'red';
  }
  if (value >= thresholds.green) return 'green';
  if (value >= thresholds.amber) return 'amber';
  return 'red';
}

export function healthColourToStrato(colour: HealthColour): 'success' | 'warning' | 'critical' {
  if (colour === 'green') return 'success';
  if (colour === 'amber') return 'warning';
  return 'critical';
}

export function healthColourToCssVar(colour: HealthColour): string {
  if (colour === 'green') return 'var(--dt-color-status-positive-default)';
  if (colour === 'amber') return 'var(--dt-color-status-warning-default)';
  return 'var(--dt-color-status-negative-default)';
}
