'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, type Query } from '@/lib/api/client';
import type { Schema } from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';

// Super admin data hooks (FR-76, FR-73, FR-97, FR-98, FR-99, FR-4). All lists are cursor pages
// except plans / discount packages, which the API returns whole (small, fixed sets).

export type KpiRange = Schema<'KpisDto'>['range'];
export type AdminHostelRow = Schema<'AdminHostelPageDto'>['data'][number];
export type AdminHostelDetail = Schema<'AdminHostelDetailDto'>;
export type AdminOwnerRow = Schema<'AdminOwnerPageDto'>['data'][number];
export type AdminUserRow = Schema<'AdminUserPageDto'>['data'][number];
export type AdminSubscriptionRow = Schema<'AdminSubscriptionPageDto'>['data'][number];
export type AdminPlan = Schema<'AdminPlanDto'>;
export type AdminPackage = Schema<'AdminPackageDto'>;
export type ResetLink = Schema<'ResetLinkResponseDto'>;
export type SubscriptionInvoice = Schema<'SubscriptionInvoicePageDto'>['data'][number];
export type City = Schema<'CityPageDto'>['data'][number];
export type Area = Schema<'AreaPageDto'>['data'][number];
export type Landmark = Schema<'LandmarkPageDto'>['data'][number];
export type Facility = Schema<'FacilityPageDto'>['data'][number];
export type PublicCity = Schema<'PublicCityListDto'>['data'][number];
export type PublicArea = Schema<'PublicAreaListDto'>['data'][number];

export const adminKeys = {
  all: ['admin'] as const,
  kpis: (range: KpiRange) => ['admin', 'kpis', range] as const,
  hostels: ['admin', 'hostels'] as const,
  hostel: (id: string) => ['admin', 'hostels', 'detail', id] as const,
  owners: ['admin', 'owners'] as const,
  users: ['admin', 'users'] as const,
  subscriptions: ['admin', 'subscriptions'] as const,
  subscriptionInvoices: (hostelId: string) => ['admin', 'subscription-invoices', hostelId] as const,
  plans: ['admin', 'plans'] as const,
  packages: ['admin', 'packages'] as const,
  masterData: (kind: MasterDataKind) => ['admin', 'master-data', kind] as const,
  publicCities: ['public', 'cities'] as const,
  publicAreas: (cityId: string) => ['public', 'areas', cityId] as const,
};

// --- KPIs (FR-97) -------------------------------------------------------------------------

export function useKpis(range: KpiRange) {
  return useQuery({
    queryKey: adminKeys.kpis(range),
    queryFn: ({ signal }) => api<Schema<'KpisDto'>>('/admin/kpis', { query: { range }, signal }),
  });
}

// --- Hostels (FR-76) ----------------------------------------------------------------------

export function useAdminHostels(query: Query) {
  return useCursorList<Schema<'AdminHostelPageDto'>>(adminKeys.hostels, '/admin/hostels', query);
}

export function useAdminHostel(id: string) {
  return useQuery({
    queryKey: adminKeys.hostel(id),
    queryFn: ({ signal }) => api<AdminHostelDetail>(`/admin/hostels/${id}`, { signal }),
  });
}

export type HostelAction = 'approve' | 'reject' | 'remove' | 'restore';

export function useHostelAction(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ action, reason }: { action: HostelAction; reason?: string }) =>
      api<AdminHostelDetail>(`/admin/hostels/${id}/${action}`, {
        method: 'POST',
        body: action === 'reject' || action === 'remove' ? { reason } : undefined,
      }),
    onSuccess: (data) => {
      qc.setQueryData(adminKeys.hostel(id), data);
      void qc.invalidateQueries({ queryKey: adminKeys.hostels });
      void qc.invalidateQueries({ queryKey: ['admin', 'kpis'] });
    },
  });
}

export function useCreateHostelForOwner() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ ownerId, body }: { ownerId: string; body: Schema<'CreateHostelDto'> }) =>
      api<Schema<'HostelResponseDto'>>(`/admin/owners/${ownerId}/hostels`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.hostels });
      void qc.invalidateQueries({ queryKey: adminKeys.owners });
    },
  });
}

// --- Owners & users (FR-76, FR-4) ---------------------------------------------------------

export function useAdminOwners(query: Query) {
  return useCursorList<Schema<'AdminOwnerPageDto'>>(adminKeys.owners, '/admin/owners', query);
}

export function useAdminUsers(query: Query) {
  return useCursorList<Schema<'AdminUserPageDto'>>(adminKeys.users, '/admin/users', query);
}

export function useSetUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      api<AdminUserRow>(`/admin/users/${userId}`, { method: 'PATCH', body: { isActive } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.users });
      void qc.invalidateQueries({ queryKey: adminKeys.owners });
    },
  });
}

export function useCreateOwner() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: Schema<'CreateOwnerDto'>) =>
      api<Schema<'CreatedOwnerDto'>>('/admin/owners', { method: 'POST', body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.owners });
      void qc.invalidateQueries({ queryKey: adminKeys.users });
    },
  });
}

export function useResetLink() {
  return useMutation({
    mutationFn: (userId: string) =>
      api<ResetLink>(`/admin/users/${userId}/password-reset-link`, { method: 'POST' }),
  });
}

// --- Subscriptions (FR-73, FR-76) ---------------------------------------------------------

export function useAdminSubscriptions(query: Query) {
  return useCursorList<Schema<'AdminSubscriptionPageDto'>>(
    adminKeys.subscriptions,
    '/admin/subscriptions',
    query,
  );
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, body }: { id: string; body: Schema<'UpdateAdminSubscriptionDto'> }) =>
      api<AdminSubscriptionRow>(`/admin/subscriptions/${id}`, { method: 'PATCH', body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.subscriptions });
      void qc.invalidateQueries({ queryKey: ['admin', 'kpis'] });
    },
  });
}

/**
 * A hostel's subscription bills. There is no admin endpoint (API_GAPS), so this reads the
 * owner route, which a Super Admin can call only inside a support session for that hostel.
 */
export function useSubscriptionInvoices(hostelId: string, enabled: boolean) {
  return useCursorList<Schema<'SubscriptionInvoicePageDto'>>(
    adminKeys.subscriptionInvoices(hostelId),
    `/hostels/${hostelId}/subscription/invoices`,
    {},
    { enabled },
  );
}

export function useRecordSubscriptionPayment(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({
      invoiceId,
      body,
    }: {
      invoiceId: string;
      body: Schema<'RecordSubscriptionPaymentDto'>;
    }) =>
      api<Schema<'SubscriptionPaymentResultDto'>>(
        `/admin/subscription-invoices/${invoiceId}/payments`,
        { method: 'POST', body },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.subscriptions });
      void qc.invalidateQueries({ queryKey: adminKeys.subscriptionInvoices(hostelId) });
      void qc.invalidateQueries({ queryKey: ['admin', 'kpis'] });
    },
  });
}

// --- Plans & discount packages (FR-99) ----------------------------------------------------

export function usePlans() {
  return useQuery({
    queryKey: adminKeys.plans,
    queryFn: ({ signal }) => api<Schema<'AdminPlanListDto'>>('/admin/plans', { signal }),
    select: (r) => r.data,
  });
}

export function useSavePlan() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (
      input:
        | { id: string; body: Schema<'UpdatePlanDto'> }
        | { id?: undefined; body: Schema<'CreatePlanDto'> },
    ) =>
      input.id
        ? api<AdminPlan>(`/admin/plans/${input.id}`, { method: 'PATCH', body: input.body })
        : api<AdminPlan>('/admin/plans', { method: 'POST', body: input.body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.plans }),
  });
}

export function useSetCityRates() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, rates }: { id: string; rates: Schema<'SetCityRatesDto'>['rates'] }) =>
      api<AdminPlan>(`/admin/plans/${id}/city-rates`, { method: 'PUT', body: { rates } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.plans }),
  });
}

export function usePackages() {
  return useQuery({
    queryKey: adminKeys.packages,
    queryFn: ({ signal }) =>
      api<Schema<'AdminPackageListDto'>>('/admin/discount-packages', { signal }),
    select: (r) => r.data,
  });
}

export function useSavePackage() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (
      input:
        | { id: string; body: Schema<'UpdatePackageDto'> }
        | { id?: undefined; body: Schema<'CreatePackageDto'> },
    ) =>
      input.id
        ? api<AdminPackage>(`/admin/discount-packages/${input.id}`, {
            method: 'PATCH',
            body: input.body,
          })
        : api<AdminPackage>('/admin/discount-packages', { method: 'POST', body: input.body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.packages }),
  });
}

// --- Master data (FR-98) ------------------------------------------------------------------

export type MasterDataKind = 'cities' | 'areas' | 'universities' | 'metro-stations' | 'facilities';

export function useMasterDataList<P extends { data: unknown[]; nextCursor: string | null }>(
  kind: MasterDataKind,
  query: Query = {},
) {
  return useCursorList<P>(adminKeys.masterData(kind), `/admin/master-data/${kind}`, query, {
    limit: 50,
  });
}

export function useSaveMasterData(kind: MasterDataKind) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      api<unknown>(id ? `/admin/master-data/${kind}/${id}` : `/admin/master-data/${kind}`, {
        method: id ? 'PATCH' : 'POST',
        body,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.masterData(kind) });
      void qc.invalidateQueries({ queryKey: ['public'] });
    },
  });
}

/** Active cities / areas for pickers (public master data, small lists). */
export function usePublicCities() {
  return useQuery({
    queryKey: adminKeys.publicCities,
    queryFn: ({ signal }) =>
      api<Schema<'PublicCityListDto'>>('/public/master-data/cities', { signal }),
    select: (r) => r.data,
    staleTime: 5 * 60_000,
  });
}

export function usePublicAreas(cityId: string | undefined) {
  return useQuery({
    queryKey: adminKeys.publicAreas(cityId ?? ''),
    queryFn: ({ signal }) =>
      api<Schema<'PublicAreaListDto'>>(`/public/master-data/cities/${cityId}/areas`, { signal }),
    select: (r) => r.data,
    enabled: Boolean(cityId),
    staleTime: 5 * 60_000,
  });
}
