import { FeedShell } from "@/components/FeedShell";
import { getFeedData } from "@/lib/feed-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialFeed = await getFeedData({
    tag: "all",
    limit: 40,
  });

  return <FeedShell initialFeed={initialFeed} />;
}
