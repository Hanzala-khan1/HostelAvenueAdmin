import type { Permission } from '@/lib/api/types';

// Display order of the API's permission enum (values come from the spec type; the
// `Exhaustive` check fails to compile if the API adds or removes a value).
export const PERMISSION_GROUPS = [
  ['SEAT_STATUS_WRITE', 'ROOMS_WRITE'],
  ['RESIDENTS_READ', 'RESIDENTS_WRITE', 'CNIC_VIEW'],
  ['BILLING_READ', 'BILLING_WRITE', 'EXPENSES_WRITE'],
  ['SEAT_REQUESTS_READ', 'SEAT_REQUESTS_WRITE'],
  ['REPORTS_READ', 'IMPORT', 'HOSTEL_PROFILE_WRITE'],
] as const satisfies readonly (readonly Permission[])[];

type Listed = (typeof PERMISSION_GROUPS)[number][number];
type Exhaustive = Exclude<Permission, Listed> extends never ? true : never;
const exhaustive: Exhaustive = true;
void exhaustive;

export const ALL_PERMISSIONS: Permission[] = PERMISSION_GROUPS.flat();

/** UI presets from FR-3 ("Warden", "Manager") — a starting point the owner can change. */
export const PRESETS: Record<'warden' | 'manager', Permission[]> = {
  warden: [
    'SEAT_STATUS_WRITE',
    'RESIDENTS_READ',
    'RESIDENTS_WRITE',
    'BILLING_READ',
    'BILLING_WRITE',
    'SEAT_REQUESTS_READ',
    'SEAT_REQUESTS_WRITE',
  ],
  manager: ALL_PERMISSIONS,
};
