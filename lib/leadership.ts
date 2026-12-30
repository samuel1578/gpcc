export type Leader = {
  slug: string
  name: string
  role: string
  image: string
  /** Centre of the face as a percentage of the photo, and how far to zoom in for round portraits. */
  face: { x: number; y: number; zoom: number }
  bio: string
}

/**
 * The one source for leadership names, roles and portraits.
 *
 * DO NOT rename a slug. Sermons store it in the database (sermons.speaker_slug),
 * so a renamed slug removes that leader's byline from every sermon they preached.
 * Names, roles and photos can change freely.
 */
export const PASTORAL_BOARD: Leader[] = [
  // TOP ROW
  {
    slug: "henry-ampomah-boateng",
    name: "Apostle Henry Ampomah-Boateng",
    role: "Chairman & Founder",
    image: "/images/pastors/headpastorj.jpg",
    face: { x: 57, y: 33, zoom: 1.5 },
    bio: "Visionary leader and founder of GPCC, dedicated to spreading the gospel and building a community of faith.",
  },
  {
    slug: "perpetual-ampomah-boateng",
    name: "Lady Pastor Perpetual Ampomah-Boateng",
    role: "Vice Chairperson",
    image: "/images/pastors/vice-president.jpg",
    face: { x: 45, y: 28, zoom: 1.8 },
    bio: "Co-founder and leader, passionate about women's ministry and family life within the church.",
  },
  // MIDDLE ROW
  {
    slug: "benjamin-gogoe",
    name: "Pastor Benjamin Gogoe",
    role: "Associate Pastor",
    image: "/images/pastors/pastor-benjamin.jpg",
    face: { x: 50, y: 16, zoom: 2.8 },
    bio: "Dedicated to pastoral care and spiritual growth of the congregation.",
  },
  {
    slug: "ruby-aikins-larbi",
    name: "Rev Dr. Mrs Ruby Aikins-Larbi",
    role: "Associate Pastor",
    image: "/images/pastors/pastor-ruby.png",
    face: { x: 49, y: 29, zoom: 2.2 },
    bio: "Serving with excellence in teaching and leadership development.",
  },
  // BOTTOM ROW
  {
    slug: "paulina-simpson",
    name: "Pastor Paulina Simpson",
    role: "Associate Pastor",
    image: "/images/pastors/pastor-paulina.png",
    face: { x: 51, y: 17, zoom: 2.75 },
    bio: "Passionate about discipleship and community outreach.",
  },
  {
    slug: "samuel-konadu-wiafe",
    name: "Pastor Samuel Konadu Wiafe",
    role: "Associate Pastor",
    image: "/images/pastors/pastor-wiafe.png",
    face: { x: 47, y: 18, zoom: 2.5 },
    bio: "Leading with a heart for youth and spiritual transformation.",
  },
  {
    slug: "maxwell-mensah-brayie",
    name: "Pastor Maxwell Mensah Brayie",
    role: "Associate Pastor",
    image: "/images/pastors/pastor-maxwell.png",
    face: { x: 48, y: 16, zoom: 2.8 },
    bio: "Committed to the ministry of the Word and pastoral support.",
  },
]

export function findLeader(slug: string): Leader | undefined {
  return PASTORAL_BOARD.find((leader) => leader.slug === slug)
}
