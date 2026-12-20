"use client";

import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TiptapDocument } from "@/types/articles";

interface TiptapEditorProps {
  initialContent: TiptapDocument;
  onChange: (doc: TiptapDocument) => void;
}

export function TiptapEditor({ initialContent, onChange }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
          class: "underline text-kardashev-black",
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "my-4 max-w-full border border-kardashev-black/15",
        },
      }),
    ],
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "min-h-[320px] p-4 text-sm leading-relaxed text-kardashev-black focus:outline-none [&_h2]:mt-5 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-semibold [&_p]:my-2.5 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-kardashev-black [&_blockquote]:pl-4 [&_blockquote]:italic",
      },
    },
    onUpdate({ editor: current }) {
      onChange(current.getJSON() as TiptapDocument);
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[360px] border border-kardashev-black/20 bg-kardashev-offwhite p-4 text-xs text-[#595959]">
        Loading editor...
      </div>
    );
  }

  function handleSetLink() {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Enter link URL (https://...)", previousUrl ?? "");
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url.trim() })
      .run();
  }

  function handleAddImage() {
    if (!editor) return;
    const url = window.prompt("Enter image URL (https://...)");
    if (!url || !url.trim()) return;
    editor.chain().focus().setImage({ src: url.trim() }).run();
  }

  const toolbarButtons = [
    {
      label: "Paragraph",
      icon: Pilcrow,
      active: editor.isActive("paragraph"),
      onClick: () => editor.chain().focus().setParagraph().run(),
    },
    {
      label: "Heading 2",
      icon: Heading2,
      active: editor.isActive("heading", { level: 2 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Heading 3",
      icon: Heading3,
      active: editor.isActive("heading", { level: 3 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "Bold",
      icon: Bold,
      active: editor.isActive("bold"),
      onClick: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: Italic,
      active: editor.isActive("italic"),
      onClick: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Bullet List",
      icon: List,
      active: editor.isActive("bulletList"),
      onClick: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Ordered List",
      icon: ListOrdered,
      active: editor.isActive("orderedList"),
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Blockquote",
      icon: Quote,
      active: editor.isActive("blockquote"),
      onClick: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Link",
      icon: Link2,
      active: editor.isActive("link"),
      onClick: handleSetLink,
    },
    {
      label: "Image",
      icon: ImagePlus,
      active: false,
      onClick: handleAddImage,
    },
  ];

  return (
    <div className="border border-kardashev-black/20 bg-kardashev-white">
      <div
        role="toolbar"
        aria-label="Article formatting controls"
        className="flex flex-wrap items-center gap-1 border-b border-kardashev-black/15 bg-kardashev-offwhite p-2"
      >
        {toolbarButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={btn.onClick}
              aria-label={btn.label}
              aria-pressed={btn.active}
              title={btn.label}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center border text-xs transition-colors",
                btn.active
                  ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                  : "border-transparent bg-transparent text-kardashev-black hover:border-kardashev-black/20 hover:bg-kardashev-white"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          );
        })}

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            aria-label="Undo"
            title="Undo"
            className="inline-flex h-8 w-8 items-center justify-center text-kardashev-black hover:bg-kardashev-white disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            aria-label="Redo"
            title="Redo"
            className="inline-flex h-8 w-8 items-center justify-center text-kardashev-black hover:bg-kardashev-white disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
