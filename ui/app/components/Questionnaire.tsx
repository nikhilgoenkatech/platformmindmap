import React, { useState } from 'react';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Heading, Text } from '@dynatrace/strato-components/typography';
import { Button } from '@dynatrace/strato-components/buttons';
import { useNav } from '../App';

const STEP1_OPTIONS: { label: string; domain: string }[] = [
  { label: 'Incidents taking too long to resolve', domain: 'incidentLifecycle' },
  { label: 'Dynatrace costs are growing', domain: 'costOptimisation' },
  { label: 'Poor digital experience signals', domain: 'experienceSecurity' },
  { label: 'Low platform adoption across teams', domain: 'platformAdoption' },
  { label: 'Compliance and governance gaps', domain: 'governance' },
  { label: 'Coverage gaps in monitoring', domain: 'foundation' },
];

const STEP2_OPTIONS = [
  'Reliability SLAs and downtime',
  'Cost reduction targets',
  'Security and compliance audits',
  'Developer productivity',
  'Customer experience metrics',
];

interface QuestionnaireProps {
  onClose: () => void;
}

export const Questionnaire = ({ onClose }: QuestionnaireProps) => {
  const { goDomain } = useNav();
  const [step, setStep] = useState(0);
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [selectedStep2, setSelectedStep2] = useState<string | null>(null);

  const handleStep1 = (domain: string) => {
    setSelectedDomain(domain);
    setStep(1);
  };

  const handleStep2 = (option: string) => {
    setSelectedStep2(option);
    setStep(2);
  };

  const handleStep3 = () => {
    if (selectedDomain) {
      const domainLabel = STEP1_OPTIONS.find((o) => o.domain === selectedDomain)?.label ?? selectedDomain;
      goDomain(selectedDomain);
      onClose();
    }
  };

  return (
    <div
      style={{
        background: 'var(--dt-color-surface-raised)',
        border: '1px solid var(--dt-color-border-default)',
        borderRadius: 'var(--dt-border-radius-medium)',
        padding: 'var(--dt-space-500)',
        maxWidth: 560,
        width: '100%',
      }}
    >
      <Flex justifyContent="space-between" alignItems="center" style={{ marginBottom: 'var(--dt-space-400)' }}>
        <Heading level={4} as="h2">
          Guide me — Step {step + 1} of 3
        </Heading>
        <Button variant="default" onClick={onClose}>
          ✕
        </Button>
      </Flex>

      {step === 0 && (
        <Flex flexDirection="column" gap={12}>
          <Text>What keeps your team up at night?</Text>
          {STEP1_OPTIONS.map((opt) => (
            <Button
              key={opt.domain}
              variant="default"
              width="full"
              textAlign="start"
              onClick={() => handleStep1(opt.domain)}
            >
              {opt.label}
            </Button>
          ))}
        </Flex>
      )}

      {step === 1 && (
        <Flex flexDirection="column" gap={12}>
          <Text>Where is leadership pressure coming from?</Text>
          {STEP2_OPTIONS.map((opt) => (
            <Button
              key={opt}
              variant="default"
              width="full"
              textAlign="start"
              onClick={() => handleStep2(opt)}
            >
              {opt}
            </Button>
          ))}
        </Flex>
      )}

      {step === 2 && (
        <Flex flexDirection="column" gap={16}>
          <Text>Are you confident you&apos;re getting full value from Dynatrace?</Text>
          <Flex gap={8}>
            <Button variant="default" onClick={handleStep3}>
              Yes
            </Button>
            <Button variant="default" onClick={handleStep3}>
              No
            </Button>
            <Button variant="default" onClick={handleStep3}>
              Unsure
            </Button>
          </Flex>
          <Text style={{ color: 'var(--dt-color-text-reduced-emphasis)', fontSize: '13px' }}>
            Based on your answers, your highest priority area is{' '}
            <strong>
              {STEP1_OPTIONS.find((o) => o.domain === selectedDomain)?.label ?? selectedDomain}
            </strong>{' '}
            — here&apos;s what your tenant data shows.
          </Text>
        </Flex>
      )}
    </div>
  );
};
