import type { AuthUser } from '../services/api'

export type Role = AuthUser['role']

// Hanya untuk mengatur tampilan. Pengamanan tetap harus dilakukan di backend.
export function punyaAkses(user: AuthUser, diizinkan: Role[]): boolean {
  return diizinkan.includes(user.role)
}