const ACTIVITY_DAY_COUNT = 7

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function getRecentActivityDays(referenceDate = new Date()): Date[] {
  const today = new Date(referenceDate)
  today.setHours(0, 0, 0, 0)

  return Array.from({ length: ACTIVITY_DAY_COUNT }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (ACTIVITY_DAY_COUNT - index - 1))
    return date
  })
}

export function countRecordsByDay<T>(
  records: readonly T[],
  getDate: (record: T) => Date | null | undefined,
  days: readonly Date[],
): number[] {
  const indexes = new Map(days.map((date, index) => [getDayKey(date), index]))
  const counts = Array.from({ length: days.length }, () => 0)

  records.forEach((record) => {
    const date = getDate(record)
    if (!date || Number.isNaN(date.getTime())) return
    const index = indexes.get(getDayKey(date))
    if (index !== undefined) counts[index] += 1
  })

  return counts
}
