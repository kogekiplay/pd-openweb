import { createContext } from 'react';
import type { ReactNode } from 'react';

export interface UserDrawerThemeExtraProps {
  onClose: () => void;
}

export type UserDrawerThemeExtraRenderer = (props: UserDrawerThemeExtraProps) => ReactNode;

export const UserDrawerThemeExtraContext = createContext<UserDrawerThemeExtraRenderer | null>(null);

export interface AppearancePanelBridge {
  open: () => void;
}

export const AppearancePanelBridgeContext = createContext<AppearancePanelBridge | null>(null);
