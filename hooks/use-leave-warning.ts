import { useEffect } from "react"

/** While `message` is set, ask before closing the tab or following a link in the app. */
export function useLeaveWarning(message: string | null) {
    useEffect(() => {
        if (!message) return

        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault()
            event.returnValue = ""
        }

        // Next.js links do not trigger beforeunload.
        const onClick = (event: MouseEvent) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null
            if (!link || (link.target && link.target !== "_self") || link.origin !== window.location.origin) return

            if (!window.confirm(message)) {
                event.preventDefault()
                event.stopPropagation()
            }
        }

        window.addEventListener("beforeunload", onBeforeUnload)
        window.addEventListener("click", onClick, true)
        return () => {
            window.removeEventListener("beforeunload", onBeforeUnload)
            window.removeEventListener("click", onClick, true)
        }
    }, [message])
}
