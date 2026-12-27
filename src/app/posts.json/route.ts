import { getAllItems } from '@/lib/content'

export const dynamic = 'force-static'

/** Every post as a card, newest first. The home page loads it when a reader filters or asks for more posts. */
export const GET = () => Response.json(getAllItems())
