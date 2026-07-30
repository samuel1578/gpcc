import type { Metadata } from "next"

export const metadata: Metadata = {
    title: "Who We Are",
    description: "Our story, our faith, and our purpose at Global Peace Christian Centre.",
    alternates: {
        canonical: "/about/who-we-are",
    },
    openGraph: {
        url: "/about/who-we-are",
    },
}

export default function WhoWeAreLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
