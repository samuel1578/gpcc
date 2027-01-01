"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import Image from "next/image"
import { LayoutDashboard, FileText, Calendar, ImageIcon, LogOut, Mail, MessageSquare, HeartHandshake, PlayCircle } from "lucide-react"
import { SITE } from "@/lib/site"
import { cn } from "@/lib/utils"
import { logout } from "@/lib/actions/auth"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarInset,
} from "@/components/ui/sidebar"
import { AdminPageBanner } from "@/components/admin/admin-page-banner"

import { usePathname } from "next/navigation"

const adminNav = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Testimonies", href: "/admin/testimonies", icon: FileText },
    { label: "Events", href: "/admin/events", icon: Calendar },
    { label: "Newsletter", href: "/admin/newsletter", icon: Mail },
    { label: "Gallery", href: "/admin/gallery", icon: ImageIcon },
    { label: "Sermons", href: "/admin/sermons", icon: PlayCircle },
    { label: "Feedback", href: "/admin/feedback", icon: MessageSquare },
    { label: "Pledges", href: "/admin/pledges", icon: HeartHandshake },
]

const EVENT_EDITOR = /^\/admin\/events\/(create|[^/]+\/edit)$/

export default function AdminLayoutClient({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    // These pages have their own bar, which can only stick without the padded scroll area below.
    const isEventEditor = EVENT_EDITOR.test(pathname)

    return (
        <SidebarProvider>
            <div className="flex min-h-screen w-full bg-[#f5f3ee]">
                <Sidebar className="glass-panel-dark border-r border-white/10" collapsible="icon">
                    <SidebarHeader className="border-b border-white/10 px-4 py-5">
                        <Link href="/" className="flex items-start gap-3">
                            <Image
                                src="/images/hero/logo.png"
                                alt="GPCC Logo"
                                width={48}
                                height={48}
                                className="h-12 w-auto shrink-0 object-contain sm:h-14"
                            />
                            <div className="flex min-w-0 flex-col gap-1 group-data-[collapsible=icon]:hidden">
                                <span className="font-display text-[15px] font-bold leading-tight tracking-tight text-white">
                                    Global Peace Christian Centre
                                </span>
                                <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-red-400">
                                    Portal
                                </span>
                            </div>
                        </Link>
                    </SidebarHeader>
                    <SidebarContent className="p-2">
                        <SidebarMenu>
                            {adminNav.map((item) => {
                                const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`))
                                return (
                                    <SidebarMenuItem key={item.href}>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={item.label}
                                            isActive={active}
                                            className={cn(
                                                "transition-colors",
                                                active
                                                    ? "bg-white/20 text-white"
                                                    : "hover:bg-white/10 text-white/80 hover:text-white"
                                            )}
                                        >
                                            <Link href={item.href} aria-current={active ? "page" : undefined}>
                                                <item.icon className="h-4 w-4" />
                                                <span>{item.label}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )
                            })}
                        </SidebarMenu>
                    </SidebarContent>
                    <SidebarFooter className="border-t border-white/10 p-2">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <form action={logout}>
                                    <SidebarMenuButton className="w-full hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-colors">
                                        <LogOut className="h-4 w-4" />
                                        <span>Logout</span>
                                    </SidebarMenuButton>
                                </form>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarFooter>
                </Sidebar>

                {isEventEditor ? (
                    <SidebarInset className="min-w-0 bg-white">{children}</SidebarInset>
                ) : (
                    <SidebarInset className="flex flex-col">
                        <AdminPageBanner />
                        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
                            <div className="mx-auto max-w-7xl">
                                {children}
                            </div>
                        </main>
                    </SidebarInset>
                )}
            </div>
        </SidebarProvider>
    )
}
