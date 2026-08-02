import React from 'react';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { ProgressBar } from '@dynatrace/strato-components/content';
import { SkeletonText } from '@dynatrace/strato-components/content';
import { EmptyState } from '@dynatrace/strato-components-preview/content';
import { HealthColour, healthColourToStrato } from '../config/thresholds';

interface SubCapabilityCardProps {
  name: string;
  category: string;
  isLoading: boolean;
  isError: boolean;
  signalValue: number | null;
  signalLabel: string;
  signalUnit: string;
  health: HealthColour;
  progressValue: number;
  onClick: () => void;
}

export const SubCapabilityCard = ({
  name,
  category,
  isLoading,
  isError,
  signalValue,
  signalLabel,
  signalUnit,
  health,
  progressValue,
  onClick,
}: SubCapabilityCardProps) => {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'var(--dt-color-surface-raised)',
        border: '1px solid var(--dt-color-border-default)',
        borderRadius: 'var(--dt-border-radius-medium)',
        padding: 'var(--dt-space-400)',
        cursor: 'pointer',
        textAlign: 'left',
        width: '100%',
        transition: 'border-color 0.15s ease',
        outline: 'none',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor =
          'var(--dt-color-border-emphasize)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor =
          'var(--dt-color-border-default)';
      }}
    >
      <Flex flexDirection="column" gap={8}>
        <Flex justifyContent="space-between" alignItems="flex-start">
          <Heading level={5} as="h3">
            {name}
          </Heading>
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              borderRadius: '10px',
              background: 'var(--dt-color-surface-default)',
              color: 'var(--dt-color-text-reduced-emphasis)',
              whiteSpace: 'nowrap',
            }}
          >
            {category}
          </span>
        </Flex>

        {isLoading && (
          <Flex flexDirection="column" gap={4}>
            <SkeletonText />
            <SkeletonText />
          </Flex>
        )}

        {isError && !isLoading && (
          <EmptyState>
            <EmptyState.VisualPreset context="query" type="something-wrong" />
            <EmptyState.Title>Query failed</EmptyState.Title>
            <EmptyState.Details>Could not load signal data.</EmptyState.Details>
          </EmptyState>
        )}

        {!isLoading && !isError && (
          <>
            <Text style={{ fontSize: '12px', color: 'var(--dt-color-text-reduced-emphasis)' }}>
              {signalLabel}
            </Text>
            <Heading level={3} as="h3">
              {signalValue !== null ? `${signalValue}${signalUnit ? ` ${signalUnit}` : ''}` : '—'}
            </Heading>
            <ProgressBar
              value={progressValue}
              color={healthColourToStrato(health)}
              aria-label={`${name} health`}
            />
          </>
        )}
      </Flex>
    </button>
  );
};
