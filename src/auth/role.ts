import type { AuthUser } from '../services/api'
import type { Tab } from '../types'

export type Role = AuthUser['role']

export const MENU_ROLE: Record<Role, readonly Tab[]> = {
  KOKI: [
    'koki',
    'pesanan',
    'supplier',
  ],

  LOGISTIK: [
    'pesanan',
    'penerimaan',
    'checklist',
    'supplier',
  ],

  MANAJEMEN: [
    'dashboard',
    'koki',
    'pesanan',
    'penerimaan',
    'checklist',
    'supplier',
    'analitik',
    'prakiraan',
  ],
}

export const TAB_AWAL: Record<Role, Tab> = {
  KOKI: 'koki',
  LOGISTIK: 'pesanan',
  MANAJEMEN: 'dashboard',
}

export function punyaAkses(user: AuthUser, diizinkan: Role[]): boolean {
  return diizinkan.includes(user.role)
}

export function bolehBukaTab(role: Role, tab: Tab): boolean {
  return MENU_ROLE[role].includes(tab)
}
