import type { AppSettings } from '@/features/workout/domain/types'
import { KG_PER_LB, formatNumber } from './utils'

export type WeightUnit = AppSettings['unit']

export { KG_PER_LB }

/** Loads are always stored in kilograms; this converts for display and entry. */
export function kgToDisplay(kg: number, unit: WeightUnit): number {
  if (unit === 'kg') return kg
  return Math.round((kg / KG_PER_LB) * 10) / 10
}

export function displayToKg(value: number, unit: WeightUnit): number {
  const kg = unit === 'kg' ? value : value * KG_PER_LB
  return Math.round(kg * 100) / 100
}

/** Keeps the familiar plate jump in both units (2.5 kg ≈ 5 lb). */
export function stepInUnit(kgStep: number, unit: WeightUnit): number {
  if (unit === 'kg') return kgStep
  return Math.max(2.5, Math.round(kgStep / KG_PER_LB / 2.5) * 2.5)
}

export function maxLoad(unit: WeightUnit): number {
  return unit === 'kg' ? 500 : 1100
}

export function formatLoad(kg: number, unit: WeightUnit): string {
  if (kg <= 0) return 'BW'
  return `${formatNumber(kgToDisplay(kg, unit), 1)}${unit}`
}
