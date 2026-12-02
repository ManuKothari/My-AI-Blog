import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "Manu Kothari — Senior ML Engineer at Apple, specializing in LLMs, RAG, and production AI systems. Georgia Tech CS (ML), University Gold Medalist.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-12 border-b pb-8">
        <Link
          href="/"
          className="text-sm text-blue-600 dark:text-blue-400"
        >
          &larr; Home
        </Link>
        <h1 className="text-4xl font-bold mt-4">About Me</h1>
      </header>

      <div className="not-prose flex flex-col sm:flex-row items-start gap-8 mb-10">
        <Image
          src="/images/manu-kothari-512.jpg"
          alt="Manu Kothari"
          width={180}
          height={180}
          className="rounded-2xl shadow-md"
          priority
        />
        <div>
          <p className="text-lg text-zinc-700 dark:text-zinc-300 leading-relaxed">
            Senior Machine Learning Engineer at Apple, where I work on
            Apple Intelligence — building retrieval-augmented generation
            pipelines that run on-device to power personal context in photos
            ranking and retrieval.
          </p>
          <p className="text-lg text-zinc-700 dark:text-zinc-300 leading-relaxed mt-3">
            Before Apple, I built award-winning AI systems at Myntra
            (Walmart-Flipkart Group) that shipped to millions of users. I hold
            an M.S. in Computer Science (ML) from Georgia Tech with a 4.0 GPA
            and a B.E. from PES Institute of Technology as University Gold
            Medalist.
          </p>
          <div className="flex gap-4 mt-4 text-sm">
            <a
              href="https://linkedin.com/in/manukothari"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/ManuKothari"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              GitHub
            </a>
            <a
              href="mailto:manukothari@gmail.com"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Email
            </a>
          </div>
        </div>
      </div>

      <div className="prose prose-zinc dark:prose-invert max-w-none">
        <p>
          I write about taking AI from prototype to production: RAG
          architectures, LLM evaluation, multimodal embeddings, agentic systems,
          and the engineering that makes them reliable at scale.
        </p>

        <h2>What I Work On</h2>
        <ul>
          <li>
            <strong>Retrieval-Augmented Generation</strong> — Production RAG
            pipelines including on-device retrieval, agentic multi-step
            retrieval, hybrid search, and evaluation frameworks
          </li>
          <li>
            <strong>Large Language Models</strong> — Fine-tuning, prompt
            engineering, structured output, LLM-as-judge evaluation, and
            deployment at scale
          </li>
          <li>
            <strong>Multimodal AI</strong> — Systems that reason across text,
            images, and video using shared embedding spaces and
            vision-language models
          </li>
          <li>
            <strong>Search &amp; Ranking</strong> — Improved search precision
            by 4% on high-traffic queries (top 15%) serving millions of
            global users across international locales
          </li>
        </ul>

        <h2>Experience</h2>

        <h3>Apple Inc. — Cupertino, CA</h3>
        <p className="text-sm text-zinc-500 -mt-2">
          Senior Machine Learning Engineer (Oct 2021 – Present)
          <br />
          Machine Learning Engineer (Jun 2019 – Oct 2021)
        </p>
        <ul>
          <li>
            Apple Intelligence: RAG pipeline for personal intelligence using
            on-device models to enhance photos ranking and retrieval
          </li>
          <li>
            Improved search precision by 4% for high-traffic queries,
            improving accuracy for millions of global users across
            international locales
          </li>
        </ul>

        <h3>Myntra (Walmart-Flipkart Group) — Bangalore, India</h3>
        <p className="text-sm text-zinc-500 -mt-2">
          Associate Data Scientist (Jul 2016 – Jul 2018)
        </p>
        <ul>
          <li>
            Engineered SABRE (Smart AI-driven Returns) — improved ROC AUC from
            0.67 to 0.82, reduced false positives by 13%, won{" "}
            <strong>
              &ldquo;Effective Tech Implementation of the Year&rdquo;
            </strong>{" "}
            at IFF &apos;18
          </li>
          <li>
            Drove on-hold cases from 1.7% to 0.2%, resulting in a 38-point
            increase in return NPS
          </li>
        </ul>

        <h2>Education</h2>
        <ul>
          <li>
            <strong>Georgia Institute of Technology</strong> — M.S. Computer
            Science (Machine Learning specialization), <strong>GPA 4.0/4.0</strong>
          </li>
          <li>
            <strong>University of Illinois Urbana-Champaign</strong> — MBA,
            Gies College of Business
          </li>
          <li>
            <strong>PES Institute of Technology</strong> — B.E. Computer
            Science &amp; Engineering,{" "}
            <strong>University Gold Medalist, GPA 9.96/10.0</strong>
          </li>
        </ul>

        <h2>Honors &amp; Awards</h2>
        <ul>
          <li>
            <strong>2018</strong> — Winner, Innovation Challenge at Myntra
            (out of 6,000 employees)
          </li>
          <li>
            <strong>2017</strong> — Runner Up, SyneHack — All India AI
            Hackathon by Synechron
          </li>
          <li>
            <strong>2016</strong> — Finalist (South Asia), IET Present Around
            the World
          </li>
          <li>
            <strong>2016</strong> — Best Student of the Graduating Class,
            Hamsa-Karthik Alumni Award
          </li>
          <li>
            <strong>2015</strong> — SAP Star Merit Scholarship Award, Rank 1
          </li>
          <li>
            <strong>2014</strong> — Runner Up, IET India Scholarship Award
            (among 16,000 students)
          </li>
          <li>
            <strong>2014</strong> — Winner, App.Ly Hackathon by SAP Labs
          </li>
        </ul>

        <h2>Open Source &amp; Projects</h2>
        <ul>
          <li>
            <strong>
              <a
                href="https://github.com/ManuKothari/rag-eval"
                target="_blank"
                rel="noopener noreferrer"
              >
                rag-eval
              </a>
            </strong>{" "}
            — Python framework for evaluating RAG pipelines using LLM-as-judge
            (faithfulness, relevance, context precision, recall)
          </li>
        </ul>
        <p>
          Check out my{" "}
          <Link href="/blog">technical articles</Link> and{" "}
          <Link href="/demos">interactive demos</Link> for deep dives into
          production AI systems.
        </p>

        <h2>Speaking &amp; Community</h2>
        <p>
          I write about ML systems at the intersection of research and
          production. Topics I cover: RAG architecture, agentic AI patterns,
          LLM evaluation, multimodal embeddings, and the Google AI ecosystem
          (Gemini, ADK, Vertex AI).
        </p>
        <p>
          Interested in having me speak at your event or collaborate on a
          project? Reach out on{" "}
          <a
            href="https://linkedin.com/in/manukothari"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>{" "}
          or{" "}
          <a
            href="https://github.com/ManuKothari"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          .
        </p>
      </div>
    </main>
  );
}
