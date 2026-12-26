import React from 'react';
import { useStore } from '../context/StoreContext';
import { Footer } from './Footer';
import { Header } from './Header';
import { QuickViewModal } from './QuickViewModal';

export function StoreLayout({ children }: { children: React.ReactNode }) {
  const { toast } = useStore();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <QuickViewModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-sm px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.tone === 'error' ? 'bg-red-800' : 'bg-ink'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
