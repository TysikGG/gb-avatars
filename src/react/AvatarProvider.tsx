import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getEngineConfig, mergeConfig, type EngineConfig } from '../core/config.js';
import type { AvatarConfig } from '../core/types.js';

export const AvatarContext = createContext<EngineConfig | undefined>(undefined);

export function AvatarProvider({ config, children }: { config: AvatarConfig; children?: ReactNode }) {
  const parent = useContext(AvatarContext);
  const value = useMemo(() => mergeConfig(parent ?? getEngineConfig(), config), [parent, config]);
  return <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>;
}
