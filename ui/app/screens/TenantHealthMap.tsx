import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDqlQuery } from '@dynatrace-sdk/react-hooks';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import {
  OneAgentIcon,
  DavisAIIcon,
  MoneyIcon,
  ApplicationSecurityIcon,
  WorkflowsIcon,
  ServiceLevelObjectivesIcon,
} from '@dynatrace/strato-icons';
import type { SvgIconProps } from '@dynatrace/strato-icons';
import { useNav } from '../App';
import { WORKSPACE_DOMAINS, DomainWorkspaceConfig } from '../config/diagnosticChecks';

const DOMAIN_ICONS: Record<string, React.ComponentType<SvgIconProps>> = {
  foundation:         OneAgentIcon,
  incidentLifecycle:  DavisAIIcon,
  costOptimisation:   MoneyIcon,
  experienceSecurity: ApplicationSecurityIcon,
  platformAdoption:   WorkflowsIcon,
  governance:         ServiceLevelObjectivesIcon,
};

// ── Layout config ─────────────────────────────────────────────────────────────
// Percentage positions derived from original SVG layout (VW=600, VH=510, CX=300, CY=255).
// xPct = (CX + r·cos(θ)) / VW × 100, yPct = (CY + r·sin(θ)) / VH × 100
const DOMAIN_POSITIONS: Record<string, { xPct: number; yPct: number }> = {
  foundation:         { xPct: 82.3, yPct: 50.0 },
  incidentLifecycle:  { xPct: 64.6, yPct: 85.3 },
  costOptimisation:   { xPct: 29.2, yPct: 79.1 },
  experienceSecurity: { xPct: 17.8, yPct: 39.8 },
  platformAdoption:   { xPct: 41.1, yPct: 13.4 },
  governance:         { xPct: 73.2, yPct: 21.8 },
};

const NODE_SIZE   = 100; // px — domain node diameter
const CENTER_SIZE = 114; // px — hub node diameter

// Quadratic bezier from (50, 50) to domain node with slight perpendicular curve.
// SVG viewBox is 0 0 100 100 with preserveAspectRatio="none", so coordinates
// map directly to percentage positions used by the HTML nodes.
function connectorPath(xPct: number, yPct: number): string {
  const cx = 50, cy = 50;
  const dx = xPct - cx, dy = yPct - cy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const mx = (cx + xPct) / 2, my = (cy + yPct) / 2;
  const offset = 8;
  const cpx = mx - (dy / len) * offset;
  const cpy = my + (dx / len) * offset;
  return `M ${cx} ${cy} Q ${cpx.toFixed(2)} ${cpy.toFixed(2)} ${xPct} ${yPct}`;
}

type Records = Record<string, unknown>[];

// ── DomainNode ─────────────────────────────────────────────────────────────────
// Directly absolutely-positioned motion.button with explicit pixel sizes.
// Centering via negative margins (not transform:translate) so Framer Motion's
// own transform handling doesn't conflict with the centering offset.
interface DomainNodeProps {
  domain: DomainWorkspaceConfig;
  xPct: number;
  yPct: number;
  isSelected: boolean;
  isDeemphasized: boolean;
  isHovered: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClick: () => void;
}

const DomainNode: React.FC<DomainNodeProps> = ({
  domain, xPct, yPct, isSelected, isDeemphasized, isHovered,
  onEnter, onLeave, onClick,
}) => {
  const primaryCheck = domain.checks.find((c) => c.id === domain.primaryCheckId);
  const DomainIcon = DOMAIN_ICONS[domain.id] ?? null;

  const { data, isLoading } = useDqlQuery(
    { body: { query: primaryCheck?.dql ?? '' } },
    { autoFetch: !!primaryCheck?.dql, autoFetchOnUpdate: false },
  );

  const summary = useMemo(() => {
    if (!primaryCheck) return domain.checks.length === 0 ? 'Coming soon' : '';
    if (isLoading) return '…';
    const records = ((data?.records ?? []).filter(Boolean)) as Records;
    return primaryCheck.formatting.formatNode(records);
  }, [data, isLoading, primaryCheck, domain.checks.length]);

  return (
    <div
      role="button"
      tabIndex={0}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); }}
      aria-label={`${domain.name}: ${summary}`}
      style={{
        position: 'absolute',
        left: `${xPct}%`,
        top: `${yPct}%`,
        marginLeft: -(NODE_SIZE / 2),
        marginTop: -(NODE_SIZE / 2),
        width: NODE_SIZE,
        height: NODE_SIZE,
        borderRadius: '50%',
        background: 'var(--dt-colors-background-surface-default, #fff)',
        boxShadow: isSelected
          ? `0 0 0 3px ${domain.accentVar}, 0 0 0 6px ${domain.accentVar}`
          : `0 0 0 3px ${domain.accentVar}`,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '10px',
        boxSizing: 'border-box',
        outline: 'none',
        transform: `scale(${isSelected ? 1.08 : isDeemphasized ? 0.9 : 1})`,
        opacity: isDeemphasized ? 0.15 : 1,
        transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease, box-shadow 0.18s',
        zIndex: isSelected ? 20 : isHovered ? 10 : 1,
        overflow: 'visible',
      }}
    >
      {/* Hover tooltip — only rendered for icon nodes, appears above the circle */}
      {DomainIcon && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--dt-colors-background-surface-default, #fff)',
            border: `1px solid ${domain.accentVar}`,
            borderRadius: '6px',
            padding: '4px 10px',
            fontSize: '11px',
            fontWeight: 500,
            color: 'var(--dt-colors-text-neutral-default, #2f2f4f)',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            opacity: isHovered && !isDeemphasized ? 1 : 0,
            transition: 'opacity 0.18s ease',
            zIndex: 50,
            boxShadow: '0 2px 8px rgba(0,0,0,0.10)',
          }}
        >
          {isLoading ? '…' : summary}
        </div>
      )}

      {/* Icon — only for domains that have one defined */}
      {DomainIcon && (
        <DomainIcon
          size={20}
          style={{ color: domain.accentVar, marginBottom: '4px', flexShrink: 0 }}
        />
      )}

      <span
        style={{
          display: 'block',
          fontSize: '9px',
          fontWeight: 700,
          letterSpacing: '0.02em',
          lineHeight: 1.25,
          color: domain.accentVar,
          marginBottom: DomainIcon ? 0 : '4px',
          wordBreak: 'break-word',
        }}
      >
        {domain.name}
      </span>

      {/* Inline metric — only shown on nodes without an icon */}
      {!DomainIcon && (
        <span
          style={{
            display: 'block',
            fontSize: '8px',
            lineHeight: 1.3,
            color: 'var(--dt-colors-text-neutral-default, #2f2f4f)',
            wordBreak: 'break-word',
          }}
        >
          {isLoading ? '…' : summary}
        </span>
      )}
    </div>
  );
};

// ── TenantHealthMap ───────────────────────────────────────────────────────────
export const TenantHealthMap = () => {
  const { goSummary } = useNav();
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered,  setHovered]  = useState<string | null>(null);

  const handleNodeClick = useCallback(
    (domainId: string) => {
      setSelected(domainId);
      setTimeout(() => goSummary(domainId), 600);
    },
    [goSummary],
  );

  const activeDomainCount = WORKSPACE_DOMAINS.filter((d) => d.checks.length > 0).length;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '32px 24px 24px',
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {/* Page header */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <Heading level={3} as="h1">Tenant Health</Heading>
        <Text
          style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', marginTop: '4px', display: 'block' }}
        >
          Select a domain to explore its diagnostic signals
        </Text>
      </div>

      {/* ── Map container ─────────────────────────────────────────────────────
           position: relative so children can use % coords via position: absolute.
           aspect-ratio: 600/510 preserves the radial layout proportions.
           SVG sits at z-index 0 (behind), HTML nodes at z-index 1+.
      ─────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 720,
          aspectRatio: '600 / 510',
          margin: '0 auto',
        }}
      >

        {/* ── SVG connector layer (curves only — no circles, no text) ──────
             viewBox="0 0 100 100" + preserveAspectRatio="none" means SVG
             coordinates map 1-to-1 with the percentage positions of HTML nodes.
             stroke="currentColor" inherits from the SVG element's CSS `color`
             property, which resolves CSS custom variables on HTML elements.
        ──────────────────────────────────────────────────────────────────── */}
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            overflow: 'visible',
            color: 'var(--dt-colors-border-neutral-default, #dadbe4)',
          }}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {WORKSPACE_DOMAINS.map((domain) => {
            const pos = DOMAIN_POSITIONS[domain.id];
            if (!pos) return null;
            const isActive = hovered === domain.id || selected === domain.id;
            const isFaded = selected !== null && selected !== domain.id;
            return (
              <motion.path
                key={domain.id}
                d={connectorPath(pos.xPct, pos.yPct)}
                fill="none"
                stroke="currentColor"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
                animate={{
                  strokeWidth: isActive ? 2 : 1,
                  opacity: isFaded ? 0.05 : isActive ? 0.6 : 0.25,
                }}
                transition={{ duration: 0.22 }}
              />
            );
          })}
        </svg>

        {/* ── Central hub node ───────────────────────────────────────────── */}
        <motion.div
          animate={{ opacity: selected ? 0.3 : 1 }}
          transition={{ duration: 0.35 }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            marginLeft: -(CENTER_SIZE / 2),
            marginTop: -(CENTER_SIZE / 2),
            width: CENTER_SIZE,
            height: CENTER_SIZE,
            borderRadius: '50%',
            background: 'var(--dt-colors-background-surface-default, #fff)',
            boxShadow: 'var(--dt-box-shadows-surface-raised-rest, 0px 0px 0px 1px #2d2e4e0d, 0px 1px 2px #2d2e4e0d, 0px 4px 8px -2px #2d2e4e12)',
            border: '2px solid var(--dt-colors-border-neutral-default, #dadbe4)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            zIndex: 2,
          }}
        >
          <span
            style={{
              display: 'block',
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: 'var(--dt-colors-text-neutral-default, #2f2f4f)',
              marginBottom: '3px',
            }}
          >
            TENANT
          </span>
          <span
            style={{
              display: 'block',
              fontSize: '8.5px',
              color: 'var(--dt-colors-text-neutral-subdued, #595a7d)',
            }}
          >
            {activeDomainCount} domains
          </span>
        </motion.div>

        {/* ── Domain nodes ────────────────────────────────────────────────── */}
        {WORKSPACE_DOMAINS.map((domain) => {
          const pos = DOMAIN_POSITIONS[domain.id];
          if (!pos) return null;
          return (
            <DomainNode
              key={domain.id}
              domain={domain}
              xPct={pos.xPct}
              yPct={pos.yPct}
              isSelected={selected === domain.id}
              isDeemphasized={selected !== null && selected !== domain.id}
              isHovered={hovered === domain.id}
              onEnter={() => setHovered(domain.id)}
              onLeave={() => setHovered(null)}
              onClick={() => handleNodeClick(domain.id)}
            />
          );
        })}
      </div>

      {/* Hint — fades in after mount, disappears on selection */}
      <AnimatePresence>
        {!selected && (
          <motion.div
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.9, duration: 0.4 }}
            style={{ marginTop: '16px' }}
          >
            <Text style={{ color: 'var(--dt-colors-text-neutral-subdued, #595a7d)', fontSize: '12px' }}>
              Click any domain node to begin exploring
            </Text>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
