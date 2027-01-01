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

type DatedEvent = { start_date: string; end_date: string }

/** The last calendar day of an event, or null without a usable date. */
function getLastDay(event: DatedEvent): string | null {
    return (parseEventDate(event.end_date) ?? parseEventDate(event.start_date))?.iso ?? null
}

/**
 * Upcoming events, soonest first, and past ones, latest first. An event is past
 * from the day after it ends. Days are counted in UTC, which is Ghana's time.
 */
export function splitEvents<T extends DatedEvent>(events: T[], now: Date): { upcoming: T[]; past: T[] } {
    const today = now.toISOString().slice(0, 10)
    const isPast = (event: T) => {
        const lastDay = getLastDay(event)
        return lastDay !== null && lastDay < today
    }
    const byStart = (a: T, b: T) => (a.start_date ?? "").localeCompare(b.start_date ?? "")
    return {
        upcoming: events.filter((event) => !isPast(event)).sort(byStart),
        past: events.filter(isPast).sort((a, b) => byStart(b, a)),
    }
}

/** One line: "12 September 2026", "18–22 November 2026" or "1 June – 10 July 2026". */
export function formatEventDates(event: DatedEvent): string {
    const date = getEventDateDisplay(event.start_date, event.end_date)
    if (date.kind === "unknown") return "Date to be announced"
    return date.kind === "days" ? `${date.days} ${date.month}` : `${date.from} – ${date.to}`
}
