"use client"

import { Play } from "lucide-react"
import type { Sermon } from "@/lib/types/database"

interface SermonCardProps {
    sermon: Sermon
    className?: string
}

/**
 * Shared single-sermon card presentation, extracted from the Media Center
 * SermonsSwiper so both the Media Center carousel and the homepage sermon
 * spotlight render the exact same visual/effect behaviour.
 */
export function SermonCard({ sermon, className }: SermonCardProps) {
    return (
        <a
            href={sermon.youtube_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`block group ${className ?? ""}`}
        >
            <div className="glass-panel p-3 rounded-[2rem] transition-all duration-500 group-hover:shadow-[var(--shadow-elevated)] group-hover:-translate-y-2">
                <div className="relative aspect-video rounded-2xl overflow-hidden shadow-sm">
                    <img
                        src={sermon.thumbnail_url}
                        alt={sermon.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="bg-white/90 p-4 rounded-full shadow-xl transform scale-75 group-hover:scale-100 transition-transform duration-500">
                            <Play className="h-6 w-6 text-red-600 fill-current" />
                        </div>
                    </div>
                </div>
                <div className="mt-5 mb-2 text-center px-2">
                    <h4 className="font-display text-xl sm:text-2xl font-bold text-ink line-clamp-2 leading-tight transition-colors group-hover:text-red-600">
                        {sermon.title}
                    </h4>
                </div>
            </div>
        </a>
    )
}
