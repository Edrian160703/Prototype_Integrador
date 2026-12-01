import { describe, expect, it } from 'vitest'
import { countRecordsByDay, getRecentActivityDays } from '../../src/utils/adminActivity'

describe('admin activity statistics', () => {
  it('creates seven consecutive local calendar days ending today', () => {
    const days = getRecentActivityDays(new Date(2026, 10, 30, 18))

    expect(days).toHaveLength(7)
    expect([days[0].getFullYear(), days[0].getMonth(), days[0].getDate()]).toEqual([2026, 10, 24])
    expect([days[6].getFullYear(), days[6].getMonth(), days[6].getDate()]).toEqual([2026, 10, 30])
  })

  it('counts valid records only inside the requested date range', () => {
    const days = getRecentActivityDays(new Date(2026, 10, 30, 18))
    const records = [
      { createdAt: new Date(2026, 10, 24, 12) },
      { createdAt: new Date(2026, 10, 30, 9) },
      { createdAt: new Date(2026, 10, 23, 12) },
      { createdAt: new Date(Number.NaN) },
      { createdAt: null },
    ]

    expect(countRecordsByDay(records, (record) => record.createdAt, days)).toEqual([
      1, 0, 0, 0, 0, 0, 1,
    ])
  })
})
