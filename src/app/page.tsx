import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import NewsletterSignup from "./components/NewsletterSignup";

export default async function Home() {
  const posts = await getAllPosts();

  return (
    <main className="max-w-5xl mx-auto p-8 font-sans">
      <header className="mb-12 border-b pb-8 mt-12">
        <h1 className="text-4xl font-bold mb-2">Manu Kothari</h1>
        <p className="text-xl text-zinc-600 dark:text-zinc-400">
          Senior Machine Learning Engineer | AI &amp; RAG Specialist
        </p>
        <div className="flex gap-4 mt-4 text-sm text-blue-600 dark:text-blue-400">
          <a
            href="https://linkedin.com/in/manukothari"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a
            href="https://github.com/ManuKothari"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </header>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">About Me</h2>
        <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">
          I build production-grade AI systems, specializing in Large Language
          Models, Natural Language Processing, and Retrieval-Augmented Generation
          (RAG). Currently engineering machine learning solutions at Apple, with
          previous award-winning AI implementations at Myntra. I write about
          taking AI from prototype to production.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-6">Interactive Demos</h2>
        <div className="border p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <span className="text-sm font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide">
            Live Demo
          </span>
          <h3 className="text-xl font-bold mt-2 mb-3">
            <Link
              href="/demos/multimodal"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Multimodal AI Analysis with Gemini
            </Link>
          </h3>
          <p className="text-zinc-700 dark:text-zinc-300 mb-4">
            Upload any image and watch Gemini 2.5 Flash analyze it in real time
            with streaming output. Built with the Vercel AI SDK.
          </p>
          <Link
            href="/demos/multimodal"
            className="text-blue-600 dark:text-blue-400 font-medium"
          >
            Try it &rarr;
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-6">Latest Articles</h2>
        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="border p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-3 text-sm text-zinc-500">
                {post.tags?.[0] && (
                  <span className="font-medium tracking-wide uppercase">
                    {post.tags[0]}
                  </span>
                )}
                <time dateTime={post.date}>
                  {new Date(post.date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>
                <span>&middot; {post.readingTime} min read</span>
              </div>
              <h3 className="text-xl font-bold mt-2 mb-3">
                <Link
                  href={`/blog/${post.slug}`}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {post.title}
                </Link>
              </h3>
              <p className="text-zinc-700 dark:text-zinc-300 mb-4">
                {post.description}
              </p>
              <Link
                href={`/blog/${post.slug}`}
                className="text-blue-600 dark:text-blue-400 font-medium"
              >
                Read Article &rarr;
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <NewsletterSignup />
      </section>
    </main>
  );
}
