'use client';

import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

// Loaded ONLY through next/dynamic (ssr: false) from location-picker.tsx — Leaflet is heavy and
// needs `window`. The pin is a CSS div icon (no image assets to bundle).

export type LatLng = { lat: number; lng: number };

const pinIcon = L.divIcon({
  className: '',
  html: '<span style="display:block;width:28px;height:28px;border-radius:50% 50% 50% 0;background:var(--primary);border:3px solid #fff;box-shadow:0 4px 10px rgb(15 23 42 / .35);transform:rotate(-45deg)"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function ClickToPlace({
  onChange,
  disabled,
}: {
  onChange: (p: LatLng) => void;
  disabled?: boolean;
}) {
  useMapEvents({
    click(e) {
      if (!disabled) onChange({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

function FlyTo({ target }: { target: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 16), { duration: 0.4 });
  }, [target, map]);
  return null;
}

export default function LocationMap({
  center,
  value,
  flyTarget,
  onChange,
  tileUrl,
  disabled,
  label,
}: {
  center: LatLng;
  value: LatLng | null;
  /** Changes when "use my location" finds a point. */
  flyTarget: LatLng | null;
  onChange: (p: LatLng) => void;
  tileUrl: string;
  disabled?: boolean;
  label: string;
}) {
  const start = value ?? center;
  const handlers = useMemo(
    () => ({
      dragend(e: L.DragEndEvent) {
        const p = (e.target as L.Marker).getLatLng();
        onChange({ lat: p.lat, lng: p.lng });
      },
    }),
    [onChange],
  );
  return (
    <MapContainer
      center={[start.lat, start.lng]}
      zoom={value ? 16 : 13}
      scrollWheelZoom={false}
      className="h-full w-full"
      aria-label={label}
    >
      <TileLayer
        url={tileUrl}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <ClickToPlace onChange={onChange} disabled={disabled} />
      <FlyTo target={flyTarget} />
      {value && (
        <Marker
          position={[value.lat, value.lng]}
          icon={pinIcon}
          draggable={!disabled}
          eventHandlers={handlers}
        />
      )}
    </MapContainer>
  );
}
