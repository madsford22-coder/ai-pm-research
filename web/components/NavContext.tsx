'use client';
// Shared open/closed state for the mobile menu, so the menu button can live in the top bar.
import { createContext, useContext, useState } from 'react';

const NavContext = createContext<{ open: boolean; setOpen: (v: boolean) => void }>({ open: false, setOpen: () => {} });

export function NavProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <NavContext.Provider value={{ open, setOpen }}>{children}</NavContext.Provider>;
}

export const useNav = () => useContext(NavContext);

export function MenuButton() {
  const { open, setOpen } = useNav();
  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-label="Open menu"
      aria-expanded={open}
      aria-controls="site-menu"
      className="lg:hidden flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg border border-[#e7e3dd] dark:border-[#2e2b24] bg-white dark:bg-[#1e1c16] text-[#44403c] dark:text-[#c8c4bc] hover:bg-[#f0ede8] dark:hover:bg-[#2e2b24] transition-colors"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
  );
}
