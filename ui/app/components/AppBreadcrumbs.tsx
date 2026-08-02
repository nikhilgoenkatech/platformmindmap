import React from 'react';
import { Breadcrumbs } from '@dynatrace/strato-components-preview/navigation';
import { useNav } from '../App';
import { WORKSPACE_DOMAINS } from '../config/diagnosticChecks';

interface AppBreadcrumbsProps {
  /** show 'Domain Summary' crumb when on summary screen */
  showSummary?: boolean;
  /** show 'Diagnostics' crumb when on workspace screen */
  showWorkspace?: boolean;
}

export const AppBreadcrumbs = ({ showSummary, showWorkspace }: AppBreadcrumbsProps) => {
  const { nav, goMap, goSummary } = useNav();

  const domain = WORKSPACE_DOMAINS.find((d) => d.id === nav.domain);
  const domainName = domain?.name ?? nav.domain ?? '';

  return (
    <Breadcrumbs>
      <Breadcrumbs.Item as="button" onClick={goMap}>
        Tenant Health
      </Breadcrumbs.Item>
      {(showSummary || showWorkspace) && nav.domain && (
        <Breadcrumbs.Item as="button" onClick={() => goSummary(nav.domain!)}>
          {domainName}
        </Breadcrumbs.Item>
      )}
      {showWorkspace && (
        <Breadcrumbs.Item>Diagnostic Checks</Breadcrumbs.Item>
      )}
      {showSummary && !showWorkspace && (
        <Breadcrumbs.Item>Summary</Breadcrumbs.Item>
      )}
    </Breadcrumbs>
  );
};
