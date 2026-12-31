const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

type CalendarDate = { iso: string; day: number; month: string; year: number }

/** Reads only the calendar date, so the visitor's time zone cannot move an event by a day. */
export function parseEventDate(value: string | null | undefined): CalendarDate | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "")
    if (!match) return null
    const [year, month, day] = match.slice(1).map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
    return { iso: match[0], day, month: MONTHS[month - 1], year }
}

export type EventDateDisplay =
    /** Days in one month: "12" or "18–22", with "November 2026" below. */
    | { kind: "days"; days: string; month: string }
    /** Both dates in full, one per line. */
    | { kind: "range"; from: string; to: string }
    | { kind: "unknown" }

export function getEventDateDisplay(start: string | null | undefined, end: string | null | undefined): EventDateDisplay {
    const from = parseEventDate(start)
    if (!from) return { kind: "unknown" }
    const to = parseEventDate(end) ?? from

    if (from.month === to.month && from.year === to.year) {
        const days = to.day > from.day ? `${from.day}–${to.day}` : String(from.day)
        return { kind: "days", days, month: `${from.month} ${from.year}` }
    }
    return {
        kind: "range",
        from: `${from.day} ${from.month}${from.year === to.year ? "" : ` ${from.year}`}`,
        to: `${to.day} ${to.month} ${to.year}`,
    }
}
