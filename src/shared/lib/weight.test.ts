import { describe, expect, it } from 'vitest'
import { KG_PER_LB, displayToKg, formatLoad, kgToDisplay, maxLoad, stepInUnit } from './weight'
import { formatVolume } from './utils'

describe('weight units', () => {
  it('round-trips kilograms through the pound display', () => {
    for (const kg of [0, 2.5, 60, 102.06, 225]) {
      const display = kgToDisplay(kg, 'lb')
      expect(displayToKg(display, 'lb')).toBeCloseTo(kg, 1)
    }
  })

  it('uses exact kilograms when the unit is kg', () => {
    expect(kgToDisplay(62.5, 'kg')).toBe(62.5)
    expect(displayToKg(62.5, 'kg')).toBe(62.5)
  })

  it('converts 100 kg to roughly 220 lb', () => {
    expect(100 / KG_PER_LB).toBeCloseTo(220.46, 1)
    expect(kgToDisplay(100, 'lb')).toBe(220.5)
  })

  it('formats loads with the active unit and treats zero as bodyweight', () => {
    expect(formatLoad(0, 'kg')).toBe('BW')
    expect(formatLoad(60, 'kg')).toBe('60kg')
    expect(formatLoad(60, 'lb')).toBe('132.3lb')
  })

  it('keeps plate-sized jumps in both units', () => {
    expect(stepInUnit(2.5, 'kg')).toBe(2.5)
    expect(stepInUnit(2.5, 'lb')).toBe(5)
    expect(stepInUnit(5, 'lb')).toBe(10)
    expect(stepInUnit(2, 'lb')).toBeGreaterThanOrEqual(2.5)
  })

  it('allows a heavier ceiling in pounds', () => {
    expect(maxLoad('kg')).toBeLessThan(maxLoad('lb'))
  })

  it('converts aggregated volume with the same unit', () => {
    expect(formatVolume(100, 'kg')).toBe('100kg')
    expect(formatVolume(100, 'lb')).toBe('220lb')
    expect(formatVolume(1500, 'kg')).toBe('1.5t')
  })
})
