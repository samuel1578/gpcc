"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronDown, Menu, X } from "lucide-react"
import { NAV, SITE } from "@/lib/site"
import { cn } from "@/lib/utils"
import { ease } from "@/lib/motion"

export function SiteHeader() {
  const pathname = usePathname() ?? "/"

  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false)
    setAboutOpen(false)
  }, [pathname])

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      const prev = document.body.style.overflow
      document.body.style.overflow = "hidden"
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [mobileOpen])

  // Close about dropdown on outside click / escape
  useEffect(() => {
    if (!aboutOpen) return
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest("[data-about-dropdown]")) setAboutOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAboutOpen(false)
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [aboutOpen])

  if (pathname.startsWith("/admin")) {
    return null
  }

  const isHome = pathname === "/"
  const overHero = isHome && !scrolled
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    if (href === "/about") {
      const aboutChildren = NAV.find((n) => n.href === "/about")?.children ?? []
      return aboutChildren.some(
        (c) => pathname === c.href || pathname.startsWith(c.href + "/")
      )
    }
    return pathname === href || pathname.startsWith(href + "/")
  }

  return (
    <>
      <motion.header
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease }}
        className={cn(
          "fixed inset-x-0 top-0 z-[80] transition-all duration-300",
          overHero ? "bg-transparent" : "glass-panel-dark-strong",
        )}
      >
        <div className="mx-auto flex h-[72px] w-full max-w-[2200px] items-center justify-between px-4 sm:px-6 lg:h-[80px] lg:px-10 xl:h-[92px] xl:px-12 2xl:h-[100px] 2xl:px-14 min-[2200px]:h-[108px] min-[2200px]:px-16">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-3 flex-1 min-w-0"
            aria-label={`${SITE.name} home`}
          >
            <Image
              src="/images/hero/logo.png"
              alt={`${SITE.name} Logo`}
              width={96}
              height={96}
              className="h-[52px] w-auto object-contain lg:h-[56px] xl:h-[64px] 2xl:h-[72px] min-[2200px]:h-[80px]"
              style={{ width: "auto" }}
            />
            <span
              className={cn(
                "min-[360px]:hidden truncate text-sm font-display font-semibold",
                overHero ? "text-slate-900" : "text-white",
              )}
              style={{ letterSpacing: "-0.02em" }}
            >
              {SITE.shortName}
            </span>
            <span
              className={cn(
                "hidden min-[360px]:inline-block min-w-0 truncate text-[clamp(0.9rem,3.8vw,1.2rem)] lg:text-lg xl:text-[1.35rem] 2xl:text-[1.6rem] min-[2200px]:text-[1.75rem] font-display font-semibold",
                overHero ? "text-slate-900" : "text-white",
              )}
              style={{ letterSpacing: "-0.02em" }}
            >
              {SITE.name}
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden shrink-0 items-center xl:flex xl:gap-0.5 2xl:gap-1 min-[2200px]:gap-2" aria-label="Primary">
            {NAV.map((item) => {
              if (item.children) {
                return (
                  <div key={item.label} className="relative" data-about-dropdown>
                    <button
                      type="button"
                      onClick={() => setAboutOpen((v) => !v)}
                      aria-haspopup="true"
                      aria-expanded={aboutOpen}
                      className={cn(
                        "relative inline-flex items-center px-2 py-2 xl:px-2.5 2xl:px-3 min-[2200px]:px-3.5 text-[13px] 2xl:text-[15px] min-[2200px]:text-[17px] font-medium uppercase tracking-[0.1em] min-[2200px]:tracking-[0.11em] whitespace-nowrap transition-colors",
                        isActive("/about")
                          ? "text-red-600"
                          : overHero ? "text-slate-800 hover:text-slate-900" : "text-white/85 hover:text-white",
                      )}
                    >
                      {item.label}
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform",
                          aboutOpen && "rotate-180",
                        )}
                      />
                      {isActive("/about") && (
                        <motion.span
                          layoutId="nav-underline"
                          className="absolute -bottom-0.5 left-2.5 right-2.5 h-[2px] bg-red-600"
                        />
                      )}
                    </button>
                    <AnimatePresence>
                      {aboutOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.2, ease }}
                          className="absolute right-0 top-full mt-3 w-72 overflow-hidden rounded-2xl glass-panel-dark p-2 shadow-[var(--shadow-elevated)]"
                        >
                          <ul>
                            {item.children.map((c) => (
                              <li key={c.href}>
                                <Link
                                  href={c.href}
                                  className={cn(
                                    "block rounded-lg px-3 py-2 text-sm transition-colors",
                                    isActive(c.href)
                                      ? "bg-white/10 text-white"
                                      : "text-white/80 hover:bg-white/10 hover:text-white",
                                  )}
                                >
                                  {c.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex items-center px-2 py-2 xl:px-2.5 2xl:px-3 min-[2200px]:px-3.5 text-[13px] 2xl:text-[15px] min-[2200px]:text-[17px] font-medium uppercase tracking-[0.1em] min-[2200px]:tracking-[0.11em] whitespace-nowrap transition-colors",
                    isActive(item.href)
                      ? "text-red-600"
                      : overHero ? "text-slate-800 hover:text-slate-900" : "text-white/85 hover:text-white",
                  )}
                >
                  {item.label}
                  {isActive(item.href) && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute -bottom-0.5 left-2.5 right-2.5 h-[2px] bg-red-600"
                    />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className={cn(
              "inline-flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur xl:hidden",
              overHero ? "border-slate-400/30 bg-white/20 text-slate-900" : "border-white/20 bg-white/10 text-white"
            )}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </motion.header>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-sm xl:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease }}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-y-0 right-0 flex w-[min(86vw,380px)] flex-col glass-panel-dark text-white"
            >
              <div className="px-6 pt-5 pb-4">
                {/* Close button row — top right */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
                    aria-label="Close menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {/* Logo and name stacked below close button */}
                <div className="mt-4 flex flex-col items-start gap-3">
                  <Image
                    src="/images/hero/logo.png"
                    alt={`${SITE.name} Logo`}
                    width={72}
                    height={72}
                    className="h-[clamp(3.5rem,10vw,4.5rem)] w-auto object-contain"
                  />
                  <span
                    className="font-display font-semibold text-white leading-tight"
                    style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.5rem)" }}
                  >
                    {SITE.name}
                  </span>
                </div>
              </div>
              <nav className="flex-1 overflow-y-auto px-2 py-4" aria-label="Mobile">
                <ul className="space-y-1">
                  {NAV.map((item) => (
                    <li key={item.label}>
                      {item.children ? (
                        <details className="group rounded-xl">
                          <summary
                            className={cn(
                              "flex cursor-pointer list-none items-center justify-between rounded-xl px-4 py-3 text-sm font-medium uppercase tracking-[0.16em]",
                              isActive("/about")
                                ? "text-red-600"
                                : "text-white/85",
                            )}
                          >
                            {item.label}
                            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                          </summary>
                          <ul className="ml-2 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                            {item.children.map((c) => (
                              <li key={c.href}>
                                <Link
                                  href={c.href}
                                  className={cn(
                                    "block rounded-lg px-3 py-2 text-sm",
                                    isActive(c.href)
                                      ? "bg-white/10 text-white"
                                      : "text-white/75 hover:bg-white/10 hover:text-white",
                                  )}
                                >
                                  {c.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : (
                        <Link
                          href={item.href}
                          className={cn(
                            "block rounded-xl px-4 py-3 text-sm font-medium uppercase tracking-[0.16em]",
                            isActive(item.href)
                              ? "bg-white/10 text-red-600"
                              : "text-white/85 hover:bg-white/10",
                          )}
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="border-t border-white/10 px-6 py-4 text-xs text-white/60">
                <p className="mb-1 text-white/40 uppercase tracking-[0.14em] text-[10px]">Find Us</p>
                <p className="text-white/70">{SITE.contact.address}</p>
                <p className="mt-2">{SITE.contact.phones[0]}</p>
                <p>{SITE.contact.email}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
