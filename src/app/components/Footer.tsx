import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t pt-6 pb-12 text-center text-sm text-zinc-500">
      &copy; {new Date().getFullYear()} Manu Kothari &middot;{" "}
      <Link href="/blog" className="hover:underline">
        Blog
      </Link>{" "}
      &middot;{" "}
      <Link href="/about" className="hover:underline">
        About
      </Link>{" "}
      &middot;{" "}
      <Link href="/demos/multimodal" className="hover:underline">
        Demos
      </Link>{" "}
      &middot;{" "}
      <a href="/rss.xml" className="hover:underline">
        RSS
      </a>
    </footer>
  );
}
