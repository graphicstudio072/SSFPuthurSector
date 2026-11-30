import { useEffect } from 'react';
import { usePortal } from '../context/AuthContext';

export default function ThemeApplicator() {
  const { theme } = usePortal();

  useEffect(() => {
    if (!theme) return;
    const root = document.documentElement;

    if (theme.primaryColor) root.style.setProperty('--color-primary', theme.primaryColor);
    if (theme.secondaryColor) root.style.setProperty('--color-secondary', theme.secondaryColor);
    if (theme.sidebarColor) root.style.setProperty('--color-sidebar', theme.sidebarColor);
    if (theme.sidebarTextColor) root.style.setProperty('--color-sidebar-text', theme.sidebarTextColor);
    if (theme.headerColor) root.style.setProperty('--color-header', theme.headerColor);
    if (theme.cardColor) root.style.setProperty('--color-card', theme.cardColor);
    if (theme.buttonColor) root.style.setProperty('--color-button', theme.buttonColor);
    if (theme.buttonTextColor) root.style.setProperty('--color-button-text', theme.buttonTextColor);
    if (theme.textAccent) root.style.setProperty('--color-text-accent', theme.textAccent);
    if (theme.borderColor) root.style.setProperty('--color-border', theme.borderColor);
    if (theme.borderRadius) root.style.setProperty('--border-radius', theme.borderRadius);
  }, [theme]);

  return null;
}
