import React, { createContext, useContext, useState } from 'react';
import { Page } from '@dynatrace/strato-components-preview/layouts';
import { TenantHealthMap } from './screens/TenantHealthMap';
import { DomainSummary } from './screens/DomainSummary';
import { DiagnosticWorkspace } from './screens/DiagnosticWorkspace';

export type AppScreen = 'map' | 'summary' | 'workspace';

export interface NavState {
  screen: AppScreen;
  domain: string | null;
  activeCheckId: string | null;
}

interface NavContextValue {
  nav: NavState;
  goMap: () => void;
  goSummary: (domain: string) => void;
  goWorkspace: (domain: string) => void;
  openCheck: (checkId: string) => void;
  closeCheck: () => void;
}

const NavContext = createContext<NavContextValue>({
  nav: { screen: 'map', domain: null, activeCheckId: null },
  goMap: () => {},
  goSummary: () => {},
  goWorkspace: () => {},
  openCheck: () => {},
  closeCheck: () => {},
});

export const useNav = () => useContext(NavContext);

export const App = () => {
  const [nav, setNav] = useState<NavState>({
    screen: 'map',
    domain: null,
    activeCheckId: null,
  });

  const goMap = () => setNav({ screen: 'map', domain: null, activeCheckId: null });
  const goSummary = (domain: string) => setNav({ screen: 'summary', domain, activeCheckId: null });
  const goWorkspace = (domain: string) => setNav({ screen: 'workspace', domain, activeCheckId: null });
  const openCheck = (checkId: string) => setNav((prev) => ({ ...prev, activeCheckId: checkId }));
  const closeCheck = () => setNav((prev) => ({ ...prev, activeCheckId: null }));

  const renderScreen = () => {
    switch (nav.screen) {
      case 'summary':
        return <DomainSummary domainId={nav.domain!} />;
      case 'workspace':
        return <DiagnosticWorkspace domainId={nav.domain!} activeCheckId={nav.activeCheckId} />;
      default:
        return <TenantHealthMap />;
    }
  };

  return (
    <NavContext.Provider value={{ nav, goMap, goSummary, goWorkspace, openCheck, closeCheck }}>
      <Page>
        <Page.Main>{renderScreen()}</Page.Main>
      </Page>
    </NavContext.Provider>
  );
};
