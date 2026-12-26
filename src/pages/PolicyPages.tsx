import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function FaqPage() {
  const { storefront } = useStore();
  const [openIdx, setOpenIdx] = useState<number>(0);
  const faqs = storefront?.storeSettings.policies.faq ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="mb-8 border-b border-border-subtle pb-6">
        <Link to="/" className="text-xs text-ink-muted hover:text-ink">
          Home / Frequently Asked Questions
        </Link>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Clear answers about PKR pricing, Pakistani delivery zones, 9% tax, payments, and order tracking.
        </p>
      </div>

      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.question}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 py-5 text-left"
              >
                <span className="font-display text-base font-medium text-ink">{item.question}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="pb-5 text-sm leading-relaxed text-ink-secondary">{item.answer}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PolicyTextPage({
  title,
  type,
}: {
  title: string;
  type: 'delivery' | 'returns' | 'privacy' | 'terms';
}) {
  const { storefront } = useStore();
  const policies = storefront?.storeSettings.policies;

  const body =
    type === 'delivery'
      ? policies?.deliveryPolicy
      : type === 'returns'
        ? policies?.returnsPolicy
        : type === 'privacy'
          ? policies?.privacyPolicy
          : policies?.termsConditions;

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="mb-8 border-b border-border-subtle pb-6">
        <Link to="/" className="text-xs text-ink-muted hover:text-ink">
          Home / {title}
        </Link>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {title}
        </h1>
      </div>

      <div className="space-y-5 text-base leading-relaxed text-ink-secondary whitespace-pre-line">
        {body || 'Policy details are being configured by the store administrator.'}
      </div>

      <div className="mt-10 border-t border-border-subtle pt-6">
        <Link to="/shop" className="text-sm font-medium text-accent underline underline-offset-4">
          Continue shopping
        </Link>
      </div>
    </article>
  );
}
