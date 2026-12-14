"use client";

import * as React from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Underline,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The document editor: headings, lists, checklists, quotes, code and links.
 * Markdown shortcuts work too (# heading, - list, [ ] checklist, ``` code).
 */
export function NoteEditor({
  content,
  onChange,
  autofocus,
}: {
  content: string;
  onChange: (html: string, text: string) => void;
  autofocus?: boolean;
}) {
  const changed = React.useRef(onChange);
  React.useEffect(() => {
    changed.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true, defaultProtocol: "https" }, heading: { levels: [1, 2, 3] } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: "Start writing… (type # for a heading, - for a list, [ ] for a checklist)" }),
    ],
    content,
    autofocus: autofocus ? "end" : false,
    editorProps: { attributes: { class: "note-content", spellcheck: "true" } },
    onUpdate: ({ editor: e }) => changed.current(e.getHTML(), e.getText({ blockSeparator: "\n" })),
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="flex-1 px-5 py-6 sm:px-10" />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      link: e.isActive("link"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      task: e.isActive("taskList"),
      quote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address", prev ?? "https://");
    if (url === null) return;
    if (!url.trim() || url === "https://") c().extendMarkRange("link").unsetLink().run();
    else c().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const groups: { label: string; Icon: React.ElementType; on?: boolean; run: () => void; disabled?: boolean }[][] = [
    [
      { label: "Heading 1", Icon: Heading1, on: s.h1, run: () => c().toggleHeading({ level: 1 }).run() },
      { label: "Heading 2", Icon: Heading2, on: s.h2, run: () => c().toggleHeading({ level: 2 }).run() },
      { label: "Heading 3", Icon: Heading3, on: s.h3, run: () => c().toggleHeading({ level: 3 }).run() },
    ],
    [
      { label: "Bold", Icon: Bold, on: s.bold, run: () => c().toggleBold().run() },
      { label: "Italic", Icon: Italic, on: s.italic, run: () => c().toggleItalic().run() },
      { label: "Underline", Icon: Underline, on: s.underline, run: () => c().toggleUnderline().run() },
      { label: "Strikethrough", Icon: Strikethrough, on: s.strike, run: () => c().toggleStrike().run() },
      { label: "Inline code", Icon: Code, on: s.code, run: () => c().toggleCode().run() },
      { label: "Link", Icon: Link2, on: s.link, run: setLink },
    ],
    [
      { label: "Bullet list", Icon: List, on: s.bullet, run: () => c().toggleBulletList().run() },
      { label: "Numbered list", Icon: ListOrdered, on: s.ordered, run: () => c().toggleOrderedList().run() },
      { label: "Checklist", Icon: ListChecks, on: s.task, run: () => c().toggleTaskList().run() },
      { label: "Quote", Icon: Quote, on: s.quote, run: () => c().toggleBlockquote().run() },
      { label: "Code block", Icon: SquareCode, on: s.codeBlock, run: () => c().toggleCodeBlock().run() },
      { label: "Divider", Icon: Minus, run: () => c().setHorizontalRule().run() },
    ],
    [
      { label: "Undo", Icon: Undo2, run: () => c().undo().run(), disabled: !s.canUndo },
      { label: "Redo", Icon: Redo2, run: () => c().redo().run(), disabled: !s.canRedo },
    ],
  ];

  return (
    <div className="sticky top-16 z-10 flex items-center gap-0.5 overflow-x-auto border-b border-border bg-card/95 px-2 py-1.5 backdrop-blur lg:top-[72px]">
      {groups.map((g, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="mx-1 h-5 w-px shrink-0 bg-border" />}
          {g.map(({ label, Icon, on, run, disabled }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={on}
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
              className={cn(
                "shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35",
                on && "bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] text-accent hover:text-accent"
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}
