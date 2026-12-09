import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Markdown } from "@/components/Markdown";
import { COMPANY_NAME, SITE_URL } from "@/lib/constants";
import { formatPostDate, getPublishedPost, getPublishedPosts } from "@/lib/blog";
import { serializeJsonLd } from "@/lib/schema";

type RouteProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return {};

  const canonical = `${SITE_URL}/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical },
    openGraph: {
      title: post.title,
      description: post.description,
      url: canonical,
      siteName: COMPANY_NAME,
      type: "article",
      publishedTime: post.date,
    },
  };
}

function articleJsonLd(post: NonNullable<ReturnType<typeof getPublishedPost>>) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: url,
    url,
    author: {
      "@type": "Organization",
      name: COMPANY_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: COMPANY_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/numar-electric-logo-green.png`,
      },
    },
  };
}

export default async function BlogPostPage({ params }: RouteProps) {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) notFound();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd(post)) }}
      />
      <Header />
      <main>
        <article className="border-b border-zinc-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <p className="mb-4 text-sm text-zinc-500">
              <Link href="/blog" className="transition-colors hover:text-brand">
                Blog
              </Link>
            </p>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
              {formatPostDate(post.date)}
            </p>
            <h1 className="font-heading mt-4 max-w-3xl text-[2.125rem] leading-[1.15] text-brand-dark sm:text-5xl sm:leading-[1.1]">
              {post.title}
            </h1>
            <p className="mt-6 max-w-2xl text-[0.9875rem] leading-[1.75] text-zinc-600 sm:text-lg sm:leading-[1.7]">
              {post.description}
            </p>
            <div className="mt-12">
              <Markdown source={post.body} />
            </div>
          </div>
        </article>
        <Contact />
      </main>
      <Footer />
    </>
  );
}
