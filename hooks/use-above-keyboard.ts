import { useEffect, type RefObject } from "react"

/** Smaller differences come from the browser's own toolbars. */
const MIN_KEYBOARD_HEIGHT = 100
/** Phones scroll to a focused field first. */
const SETTLE_MS = 300

/**
 * Keeps a bar that sticks to the bottom of the page above the on-screen
 * keyboard, which covers the page instead of resizing it, and keeps the field
 * being typed in above the bar.
 */
export function useAboveKeyboard(barRef: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const viewport = window.visualViewport
        const bar = barRef.current
        if (!viewport || !bar) return

        let timer: ReturnType<typeof setTimeout>
        const getCovered = () => {
            // Zooming in also shrinks the visible part.
            if (viewport.scale > 1.05) return 0
            const covered = window.innerHeight - viewport.height - viewport.offsetTop
            return covered >= MIN_KEYBOARD_HEIGHT ? covered : 0
        }
        const moveBar = () => {
            const covered = getCovered()
            bar.style.transform = covered ? `translateY(${-covered}px)` : ""
        }
        const showField = () => {
            const field = document.activeElement
            if (!getCovered() || !field?.matches("input, textarea") || bar.offsetHeight === 0) return
            const overlap = field.getBoundingClientRect().bottom - (viewport.offsetTop + viewport.height - bar.offsetHeight) + 16
            if (overlap > 0) window.scrollBy(0, overlap)
        }
        const update = () => {
            moveBar()
            clearTimeout(timer)
            timer = setTimeout(showField, SETTLE_MS)
        }

        viewport.addEventListener("resize", update)
        viewport.addEventListener("scroll", moveBar)
        document.addEventListener("focusin", update)
        return () => {
            clearTimeout(timer)
            viewport.removeEventListener("resize", update)
            viewport.removeEventListener("scroll", moveBar)
            document.removeEventListener("focusin", update)
        }
    }, [barRef])
}
