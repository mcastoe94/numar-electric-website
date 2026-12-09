import type { Metadata } from "next";
import Link from "next/link";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { COMPANY_NAME, SITE_URL } from "@/lib/constants";
import { formatPostDate, getPublishedPosts } from "@/lib/blog";

const title = `Blog | ${COMPANY_NAME}`;
const description =
  "Articles from Numar Electric, a licensed electrician in Scottsdale and the Phoenix metro.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/blog`,
    siteName: COMPANY_NAME,
    type: "website",
  },
};

export default function BlogIndexPage() {
  const posts = getPublishedPosts();

  return (
    <>
      <Header />
      <main>
        <section className="border-b border-zinc-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <p className="mb-4 text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-accent sm:text-xs sm:tracking-[0.22em]">
              {COMPANY_NAME}
            </p>
            <h1 className="font-heading max-w-3xl text-[2.125rem] leading-[1.15] text-brand-dark sm:text-5xl sm:leading-[1.1]">
              Blog
            </h1>
            <p className="mt-6 max-w-2xl text-[0.9875rem] leading-[1.75] text-zinc-600 sm:text-lg sm:leading-[1.7]">
              Notes from Numar Electric on electrical work in Scottsdale and the Phoenix metro.
            </p>
          </div>
        </section>

        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {posts.length ? (
              <ul className="max-w-3xl divide-y divide-zinc-200 border-y border-zinc-200">
                {posts.map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="block py-8 transition-colors hover:text-brand">
                      <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
                        {formatPostDate(post.date)}
                      </p>
                      <h2 className="font-heading mt-3 text-3xl text-brand-dark">{post.title}</h2>
                      <p className="mt-3 text-[0.9875rem] leading-[1.75] text-zinc-600">{post.description}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="max-w-2xl text-[0.9875rem] leading-[1.75] text-zinc-600 sm:text-lg">
                No articles published yet.
              </p>
            )}
          </div>
        </section>
        <Contact />
      </main>
      <Footer />
    </>
  );
}
