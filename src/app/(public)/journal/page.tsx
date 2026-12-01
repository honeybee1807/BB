// Public page /journal: the list of published journal posts.

import type { Metadata } from "next";
import { PostCard } from "@/components/site/post-card";
import { SectionHeading } from "@/components/site/section-heading";
import { listPosts } from "@/lib/data/public";
import { staticPageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata("/journal");
}

export default async function JournalPage() {
  const posts = await listPosts();
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8 lg:py-20">
      <SectionHeading level={1} title="Journal" centered>
        <p>Travel ideas, local tips and guides to halal-friendly holidays in South Africa.</p>
      </SectionHeading>
      {posts.length > 0 ? (
        <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.id}>
              <PostCard post={post} headingLevel={2} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-14 bg-mist px-6 py-10 text-center text-muted">
          Our first stories are on the way. Please check back soon.
        </p>
      )}
    </div>
  );
}
