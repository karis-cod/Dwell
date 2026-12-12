// Demo only: remembers on this device whether the person joined as a renter or a lister,
// so Auth, Account and Home can show the right screens. Blessed replaces this with the real role from the database.
export type Role = 'renter' | 'lister';

const KEY = 'dwell-demo-role';

export function getRole(): Role {
  try {
    return localStorage.getItem(KEY) === 'lister' ? 'lister' : 'renter';
  } catch {
    return 'renter';
  }
}

export function setRole(role: Role) {
  try {
    localStorage.setItem(KEY, role);
  } catch {
    // Storage can be blocked (private window). The demo still works for this visit.
  }
}
