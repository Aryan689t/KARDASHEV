"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Share2 } from "lucide-react";

interface ArticleShareBarProps {
  title: string;
}

export function ArticleShareBar({ title }: ArticleShareBarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
        return;
      } catch {
        // Fallback to copying link if user cancels or share fails
      }
    }
    await handleCopy();
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-y border-kardashev-black/10 py-4">
      <Link
        href="/current-affairs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Current Affairs</span>
      </Link>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black transition-colors hover:bg-kardashev-offwhite"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Link copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black transition-colors hover:bg-kardashev-offwhite"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>
    </div>
  );
}
