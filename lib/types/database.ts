export interface Testimony {
    id: string;
    created_at: string;
    updated_at: string | null;
    title: string;
    slug: string;
    person_name: string | null;
    person_role: string | null;
    category: string | null;
    excerpt: string;
    content: string | null;
    quote: string | null;
    scripture_reference: string | null;
    cover_image_url: string | null;
    is_published: boolean;
    is_featured: boolean;
    is_confidential: boolean;
    display_order: number;
}

export interface PhotoHighlight {
    url: string;
    alt: string;
}

export interface Event {
    id: string;
    title: string;
    slug: string;
    event_type: "week_event" | "season_event" | string;
    status: "draft" | "published" | string;
    short_description: string | null;
    full_description: string | null;
    theme: string | null;
    scripture: string | null;
    cover_image: string | null;
    venue: string | null;
    start_date: string;
    end_date: string;
    featured: boolean;
    is_homepage_featured: boolean;
    schedule: any;
    gallery: any;
    /** Gallery Worker album id. */
    gallery_album_id: string | null;
    /** In display order. Always empty without an album. */
    photo_highlights: PhotoHighlight[];
    created_at: string;
    updated_at: string | null;
}

export interface NewsletterSubscriber {
    id: string;
    email: string;
    created_at: string;
    source: string;
    status: string;
}

export interface FeedbackSubmission {
    id: string;
    name: string;
    email: string;
    feedback_type: string;
    message: string;
    created_at: string;
}

export interface Pledge {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    amount: number;
    note: string | null;
    status: 'new' | 'contacted' | 'completed' | 'cancelled';
    created_at: string;
    updated_at: string | null;
}

export interface Sermon {
    id: string
    title: string
    youtube_url: string
    youtube_id?: string | null
    thumbnail_url: string
    created_at?: string
    updated_at?: string | null
    is_spotlight: boolean
    // Missing until the speaker SQL has been run.
    speaker_slug?: string | null
    speaker_name?: string | null
    speaker_role?: string | null
    scripture?: string | null
    sermon_date?: string | null
}
