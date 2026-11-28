export const staffRoles = {
  admin: { label: 'Admin', credentialRole: 'admin', permissions: ['read', 'check', 'counter', 'import', 'manage'] },
  downstairs: { label: 'Downstairs (Security)', credentialRole: 'bouncer', permissions: ['read', 'check', 'counter'] },
  picker: { label: 'Picker', credentialRole: 'bouncer', permissions: ['read', 'check', 'counter'] },
  awareness: { label: 'Awareness', credentialRole: 'bouncer', permissions: ['read', 'check', 'counter'] },
  manager: { label: 'Stage Manager', credentialRole: 'admin', permissions: ['read', 'check', 'counter', 'import'] },
  // View-only roles: they can see the lists and records but cannot check in, count or change anything.
  'club-manager': { label: 'Club Manager', credentialRole: 'bouncer', permissions: ['read'] },
  kasse: { label: 'Kasse', credentialRole: 'bouncer', permissions: ['read', 'check', 'counter'] },
  garderobe: { label: 'Garderobe', credentialRole: 'bouncer', permissions: ['read'] },
} as const;
export type StaffRole = keyof typeof staffRoles;
export function isStaffRole(value: string): value is StaffRole { return Object.hasOwn(staffRoles, value); }
