import { Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { Brand } from '@/components/layout/brand';
import { LocaleSwitch } from '@/components/layout/locale-switch';

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('auth');
  const tc = await getTranslations('common');
  const points = t.raw('brandPoints') as string[];
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,34rem)]">
      <aside
        data-navy-panel
        className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-fg lg:flex lg:flex-col lg:justify-between"
      >
        <div
          aria-hidden
          className="absolute -end-32 -top-32 size-[26rem] rounded-full bg-accent/10 blur-3xl"
        />
        <div aria-hidden className="absolute inset-6 rounded-[20px] border border-accent/20" />
        <span className="relative">
          <Brand name={tc('appName')} onDark />
        </span>
        <div className="relative max-w-md ps-3">
          <span className="gold-rule" />
          <p className="title-serif mt-5 text-2xl leading-snug text-sidebar-fg">
            {t('brandTagline')}
          </p>
          <ul className="mt-7 flex flex-col gap-3.5 text-sm text-sidebar-fg/85">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span className="grid size-5 shrink-0 place-items-center rounded-full border border-accent/50 text-accent">
                  <Check className="size-3" strokeWidth={2.5} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-2xs text-sidebar-muted">© {tc('appName')}</p>
      </aside>
      <main className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <span className="lg:invisible">
            <Brand name={tc('appName')} />
          </span>
          <LocaleSwitch />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
