import React from "react";
import type { TiptapDocument, TiptapMark, TiptapNode } from "@/types/articles";

function isSafeUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

function renderTextWithMarks(text: string, marks?: TiptapMark[]): React.ReactNode {
  if (!marks || marks.length === 0) {
    return text;
  }

  return marks.reduce<React.ReactNode>((acc, mark, index) => {
    switch (mark.type) {
      case "bold":
        return <strong key={index}>{acc}</strong>;
      case "italic":
        return <em key={index}>{acc}</em>;
      case "underline":
        return (
          <span key={index} className="underline">
            {acc}
          </span>
        );
      case "strike":
        return <s key={index}>{acc}</s>;
      case "code":
        return (
          <code
            key={index}
            className="bg-kardashev-offwhite px-1.5 py-0.5 font-mono text-xs"
          >
            {acc}
          </code>
        );
      case "link": {
        const href = mark.attrs?.href;
        if (!isSafeUrl(href)) return acc;
        return (
          <a
            key={index}
            href={href}
            target={href.startsWith("/") ? undefined : "_blank"}
            rel={href.startsWith("/") ? undefined : "noopener noreferrer"}
            className="underline text-kardashev-black hover:text-[#595959]"
          >
            {acc}
          </a>
        );
      }
      default:
        return acc;
    }
  }, text);
}

function renderNode(node: TiptapNode, key: number): React.ReactNode {
  const children = node.content?.map((child, idx) => renderNode(child, idx));

  switch (node.type) {
    case "doc":
      return <React.Fragment key={key}>{children}</React.Fragment>;
    case "text":
      return (
        <React.Fragment key={key}>
          {renderTextWithMarks(node.text ?? "", node.marks)}
        </React.Fragment>
      );
    case "paragraph":
      return (
        <p key={key} className="text-base leading-relaxed text-[#595959]">
          {children}
        </p>
      );
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      if (level === 3) {
        return (
          <h3
            key={key}
            className="mt-6 font-display text-xl font-semibold tracking-tight text-kardashev-black"
          >
            {children}
          </h3>
        );
      }
      return (
        <h2
          key={key}
          className="mt-8 font-display text-2xl font-semibold tracking-tight text-kardashev-black"
        >
          {children}
        </h2>
      );
    }
    case "bulletList":
      return (
        <ul
          key={key}
          className="list-disc space-y-1.5 pl-6 text-base leading-relaxed text-[#595959]"
        >
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol
          key={key}
          className="list-decimal space-y-1.5 pl-6 text-base leading-relaxed text-[#595959]"
        >
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="border-l-2 border-kardashev-black pl-5 font-serif text-lg italic leading-relaxed text-kardashev-black"
        >
          {children}
        </blockquote>
      );
    case "codeBlock":
      return (
        <pre
          key={key}
          className="overflow-x-auto border border-kardashev-black/15 bg-kardashev-white p-4 font-mono text-xs text-kardashev-black"
        >
          <code>{children}</code>
        </pre>
      );
    case "horizontalRule":
      return <hr key={key} className="my-6 border-kardashev-black/15" />;
    case "hardBreak":
      return <br key={key} />;
    case "image": {
      const src = node.attrs?.src;
      if (!isSafeUrl(src)) return null;
      const alt =
        typeof node.attrs?.alt === "string" ? node.attrs.alt : "Article visual";
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={key}
          src={src}
          alt={alt}
          loading="lazy"
          className="my-4 max-w-full border border-kardashev-black/15"
        />
      );
    }
    case "table":
      return (
        <div key={key} className="overflow-x-auto">
          <table className="w-full border-collapse border border-kardashev-black/20 text-sm">
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case "tableRow":
      return <tr key={key}>{children}</tr>;
    case "tableHeader":
      return (
        <th
          key={key}
          className="border border-kardashev-black/20 bg-kardashev-white px-3 py-2 text-left font-semibold text-kardashev-black"
        >
          {children}
        </th>
      );
    case "tableCell":
      return (
        <td
          key={key}
          className="border border-kardashev-black/20 px-3 py-2 text-[#595959]"
        >
          {children}
        </td>
      );
    default:
      return null;
  }
}

interface TiptapRendererProps {
  document: TiptapDocument;
}

export function TiptapRenderer({ document }: TiptapRendererProps) {
  return <div className="space-y-4">{renderNode(document, 0)}</div>;
}
