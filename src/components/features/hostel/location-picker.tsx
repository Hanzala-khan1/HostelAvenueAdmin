'use client';

import { Crosshair, MapPin } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { env } from '@/config/env';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import { useSetLocation } from '@/hooks/use-hostel-profile';
import { useCities } from '@/hooks/use-master-data';
import type { HostelResponse } from '@/lib/api/types';

import type { LatLng } from './location-map';

// Leaflet + react-leaflet load only on this screen (CLAUDE.md §3).
const LocationMap = dynamic(() => import('./location-map'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

/** FR-7: drop / drag the pin or use the phone's location; the API checks the city box. */
export function LocationPicker({ hostel }: { hostel: HostelResponse }) {
  const t = useTranslations('hostel.location');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const write = useWriteAccess('HOSTEL_PROFILE_WRITE');
  const cities = useCities();
  const save = useSetLocation(hostelId);
  const saved =
    hostel.lat !== null && hostel.lng !== null ? { lat: hostel.lat, lng: hostel.lng } : null;
  const [pin, setPin] = useState<LatLng | null>(saved);
  const [fly, setFly] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const onChange = useCallback((p: LatLng) => setPin(p), []);

  const city = cities.data?.find((c) => c.id === hostel.cityId);
  const center = saved ?? (city ? { lat: city.lat, lng: city.lng } : null);
  const changed = pin !== null && (pin.lat !== saved?.lat || pin.lng !== saved?.lng);

  function locateMe() {
    if (!('geolocation' in navigator)) {
      toast.error(t('geoError'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPin(p);
        setFly(p);
        setLocating(false);
      },
      () => {
        toast.error(t('geoError'));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t('hint')}</p>
      <div className="relative h-[360px] overflow-hidden rounded-[var(--radius-card)] border border-border sm:h-[440px]">
        {center ? (
          <LocationMap
            center={center}
            value={pin}
            flyTarget={fly}
            onChange={onChange}
            tileUrl={env.mapTileUrl}
            disabled={write.disabled}
            label={t('mapLabel')}
          />
        ) : (
          <Skeleton className="h-full w-full rounded-none" />
        )}
        {!pin && center && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] flex justify-center">
            <span className="rounded-full bg-surface/95 px-3 py-1.5 text-xs font-medium shadow-pop">
              <MapPin className="me-1 inline size-3.5 text-primary-text" aria-hidden /> {t('noPin')}
            </span>
          </div>
        )}
      </div>
      {save.error && <Alert tone="danger">{errorMessage(save.error)}</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={locateMe} loading={locating} disabled={write.disabled}>
          <Crosshair /> {t('useMyLocation')}
        </Button>
        <Button
          disabled={!changed || write.disabled}
          title={write.reason ? tc(write.reason) : undefined}
          loading={save.isPending}
          onClick={() => pin && save.mutate(pin, { onSuccess: () => toast.success(t('saved')) })}
        >
          {t('save')}
        </Button>
        {pin && (
          <span className="num ms-auto text-2xs text-muted">
            {pin.lat.toFixed(6)}, {pin.lng.toFixed(6)}
          </span>
        )}
      </div>
    </div>
  );
}
