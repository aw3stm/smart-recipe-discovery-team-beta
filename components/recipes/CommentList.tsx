import type { RecipeComment } from "@/types/RecipeComment";

interface CommentListProps {
  comments: RecipeComment[];
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function isValidAvatarUrl(url: string): boolean {
  try {
    const parsed = new URL(url);

    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export default function CommentList({ comments }: CommentListProps) {
  if (comments.length === 0) {
    return (
      <p className="text-sm text-text">
        No comments yet. Be the first to share a tip!
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {comments.map((comment) => (
        <li key={comment.id} className="space-y-3 py-4">
          <div className="flex items-center gap-3">
            {comment.author.avatar?.url &&
              isValidAvatarUrl(comment.author.avatar.url) && (
                // External user avatars may originate from arbitrary hosts.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={comment.author.avatar.url}
                  alt=""
                  width={40}
                  height={40}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="size-10 shrink-0 rounded-full object-cover"
                />
              )}

            <div className="min-w-0">
              <p className="font-semibold wrap-break-word">
                {comment.author.name}
              </p>

              <time dateTime={comment.created} className="text-sm">
                {dateFormatter.format(new Date(comment.created))}
              </time>
            </div>
          </div>

          <p className="wrap-break-word whitespace-pre-wrap">{comment.text}</p>
        </li>
      ))}
    </ul>
  );
}
