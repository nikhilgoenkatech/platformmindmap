import React from 'react';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { AiIcon } from '@dynatrace/strato-icons';

interface AssistPanelProps {
  recommendation: string;
}

export const AssistPanel = ({ recommendation }: AssistPanelProps) => {
  return (
    <div
      style={{
        background: 'var(--dt-color-surface-default)',
        border: '1px solid var(--dt-color-border-warning-default)',
        borderRadius: 'var(--dt-border-radius-medium)',
        padding: 'var(--dt-space-400)',
      }}
    >
      <Flex gap={8} alignItems="center">
        <AiIcon size="small" />
        <Heading level={5} as="h3">
          Dynatrace Assist
        </Heading>
      </Flex>
      <Text
        style={{
          marginTop: 'var(--dt-space-200)',
          display: 'block',
          color: 'var(--dt-color-text-default)',
        }}
      >
        {recommendation}
      </Text>
    </div>
  );
};
