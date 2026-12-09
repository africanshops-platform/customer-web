import { Typography } from "@mui/material";
import { useStoreFeed, useStoreStatuses } from "src/app/aaqueryhooks/feedQueries";
import { timeAgo } from "../../../buz-marketplace/shops/storePage/feedTime";

const MAX_POSTS = 3;

/**
 * "From the host": the host's latest real posts and live statuses, in the left section of the stay page (a merchant profile always
 * shows its feed). Reads the public feed routes; shows nothing at all when the host has not posted, so there is never an empty box.
 */
function HostFeed({ shopId }) {
  const feed = useStoreFeed(shopId);
  const statuses = useStoreStatuses(shopId);
  const posts = (feed.data?.pages || []).flatMap((p) => p?.data?.posts ?? []).slice(0, MAX_POSTS);
  const live = statuses.data?.data?.statuses ?? [];

  if (!shopId || (feed.isLoading && statuses.isLoading)) return null;
  if (posts.length === 0 && live.length === 0) return null;

  return (
    <div data-testid="host-feed" className="mb-4">
      <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: ".06em", color: "#a8a29e", textTransform: "uppercase", mb: 1 }}>
        From the host
      </Typography>
      {live.length > 0 && (
        <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: "#c2410c", mb: 1 }}>
          {`${live.length} live ${live.length === 1 ? "status" : "statuses"} today`}
        </Typography>
      )}
      <div className="flex flex-col gap-8">
        {posts.map((p) => (
          <div key={p.id} style={{ background: "#fff", border: "1px solid #eee8df", borderRadius: 14, padding: "10px 12px" }}>
            <Typography sx={{ fontSize: 13, color: "#292524", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {p.text}
            </Typography>
            <Typography sx={{ fontSize: 11.5, color: "#a8a29e", mt: 0.5 }}>{timeAgo(p.createdAt)}</Typography>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HostFeed;
