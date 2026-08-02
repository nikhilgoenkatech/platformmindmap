import React from 'react';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { ExternalLinkIcon } from '@dynatrace/strato-icons';

interface AppLink {
  name: string;
  description: string;
  url: string;
}

interface DeepDivePanelProps {
  appLink: AppLink;
}

export const DeepDivePanel = ({ appLink }: DeepDivePanelProps) => {
  return (
    <div
      style={{
        background: 'var(--dt-color-surface-default)',
        border: '1px solid var(--dt-color-border-default)',
        borderRadius: 'var(--dt-border-radius-medium)',
        padding: 'var(--dt-space-400)',
      }}
    >
      <Heading level={5} as="h3">
        Next step: {appLink.name}
      </Heading>
      <Text style={{ marginTop: 'var(--dt-space-200)', display: 'block' }}>{appLink.description}</Text>
      <div style={{ marginTop: 'var(--dt-space-300)' }}>
        <Button
          variant="emphasized"
          onClick={() => window.open(appLink.url, '_blank', 'noopener,noreferrer')}
        >
          <Flex gap={4} alignItems="center">
            Open {appLink.name}
            <ExternalLinkIcon size="small" />
          </Flex>
        </Button>
      </div>
    </div>
  );
};
