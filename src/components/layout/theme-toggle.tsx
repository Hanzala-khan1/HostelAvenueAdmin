'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Theme = 'light' | 'dark' | 'system';
const KEY = 'ha-theme';

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  try {
    if (theme === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    /* storage unavailable */
  }
}

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const t = useTranslations('common');
  const [theme, setTheme] = useState<Theme>('system');

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === 'dark' || current === 'light' ? current : 'system');
  }, []);

  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const options: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: t('themeLight'), icon: Sun },
    { value: 'dark', label: t('themeDark'), icon: Moon },
    { value: 'system', label: t('themeSystem'), icon: Monitor },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={withLabel ? 'sm' : 'icon'} aria-label={t('theme')}>
          <Icon />
          {withLabel && t('theme')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {options.map((o) => (
          <DropdownMenuItem
            key={o.value}
            icon={<o.icon />}
            onSelect={() => {
              apply(o.value);
              setTheme(o.value);
            }}
            aria-checked={theme === o.value}
            className={theme === o.value ? 'font-semibold' : undefined}
          >
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
