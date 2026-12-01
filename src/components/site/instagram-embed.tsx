"use client";

// A home's Instagram video, behind a "play" button so nothing loads from Instagram until the guest presses it.
import { Play } from "lucide-react";
import { useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";

// Nothing loads from Instagram until the guest asks for it.
export function InstagramEmbed({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const hydrated = useHydrated();
  const match = url.match(/instagram\.com\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (!match) return null;
  const kind = match[1] === "reels" ? "reel" : match[1];
  const embed = `https://www.instagram.com/${kind}/${match[2]}/embed`;

  if (open) {
    return (
      <iframe
        src={embed}
        title={`Instagram video of ${title}`}
        className="h-[640px] w-full max-w-[400px] border border-line"
        loading="lazy"
        allowFullScreen
      />
    );
  }
  return (
    <div className="flex flex-col items-start gap-3">
      {/* Off until the page is ready, so an early tap on a slow phone is never lost. */}
      <button type="button" disabled={!hydrated} onClick={() => setOpen(true)} className="btn-outline">
        <Play aria-hidden strokeWidth={1.5} className="size-4" />
        Watch the video
      </button>
      <p className="text-[13px] text-muted">
        This loads a video from Instagram.{" "}
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          Open it on Instagram instead
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        .
      </p>
    </div>
  );
}
