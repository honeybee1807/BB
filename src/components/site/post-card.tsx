// A journal post's card in lists: cover photo, title, date and excerpt.

import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/lib/data/public";
import { formatLongDate } from "@/lib/format";
import { publicImageUrl } from "@/lib/storage";

export function PostCard({ post, headingLevel = 3 }: { post: Post; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <Link
      href={`/journal/${post.slug}`}
      className="group flex h-full flex-col bg-white shadow-[0_12px_30px_-18px_rgb(0_0_0/0.45)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {post.featured_image_path ? (
          <Image
            src={publicImageUrl("blog-images", post.featured_image_path)}
            alt=""
            fill
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-linear-to-br from-teal/25 via-mist to-sand" />
        )}
      </div>
      <div className="flex flex-1 flex-col px-6 pt-6 pb-7 sm:px-8">
        {post.published_at && (
          <p className="text-[12px] tracking-[0.12em] text-muted uppercase">
            <time dateTime={post.published_at}>{formatLongDate(post.published_at)}</time>
          </p>
        )}
        <Heading className="mt-2 font-serif text-[18.5px] leading-snug 2xl:text-[22px] text-navy group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
          {post.title}
        </Heading>
        {post.excerpt && (
          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed tracking-[0.02em] text-ink">{post.excerpt}</p>
        )}
      </div>
    </Link>
  );
}
