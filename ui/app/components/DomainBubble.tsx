import React from 'react';
import { Text } from '@dynatrace/strato-components/typography';
import { HealthColour, healthColourToCssVar } from '../config/thresholds';

interface DomainBubbleProps {
  name: string;
  icon: React.ReactNode;
  health: HealthColour;
  onClick: () => void;
  size?: number;
}

export const DomainBubble = ({ name, icon, health, onClick, size = 100 }: DomainBubbleProps) => {
  const borderColor = healthColourToCssVar(health);

  return (
    <button
      onClick={onClick}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--dt-color-surface-raised)',
        border: `3px solid ${borderColor}`,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '4px',
        padding: '8px',
        boxShadow: `0 0 12px ${borderColor}40`,
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        outline: 'none',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.08)';
        (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 0 20px ${borderColor}70`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
        (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 0 12px ${borderColor}40`;
      }}
    >
      <span style={{ color: 'var(--dt-color-text-default)' }}>{icon}</span>
      <Text
        style={{
          fontSize: '10px',
          textAlign: 'center',
          color: 'var(--dt-color-text-default)',
          lineHeight: '1.2',
          wordBreak: 'break-word',
        }}
      >
        {name}
      </Text>
    </button>
  );
};
