import { useMemo, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import {
  Bold,
  Code,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Save,
  Strikethrough,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Note } from "../types";

type NotePayload = { title: string; content: string; tags: string[] };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Convert the supported Markdown subset into safe HTML for the editable surface. */
export function markdownToEditorHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;
  let code: string[] | null = null;

  const inline = (raw: string): string => {
    let value = escapeHtml(raw);
    value = value.replace(/`([^`]+)`/g, "<code>$1</code>");
    value = value.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer noopener">$1</a>');
    value = value.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    value = value.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    value = value.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    value = value.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
    value = value.replace(/(^|[^_])_([^_]+)_/g, "$1<em>$2</em>");
    return value;
  };

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(`<p>${inline(paragraph.join(" "))}</p>`);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push(`<${list.type}>${list.items.map((item) => `<li><p>${inline(item)}</p></li>`).join("")}</${list.type}>`);
      list = null;
    }
  };

  for (const line of lines) {
    if (line.startsWith("```")) {
      flushParagraph();
      flushList();
      if (code) {
        blocks.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
        code = null;
      } else code = [];
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const type = unordered ? "ul" : "ol";
      if (list && list.type !== type) flushList();
      if (!list) list = { type, items: [] };
      list.items.push((unordered ?? ordered)![1]);
      continue;
    }
    flushList();
    if (!line.trim()) {
      flushParagraph();
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      blocks.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushParagraph();
      blocks.push(`<blockquote><p>${inline(line.replace(/^>\s?/, ""))}</p></blockquote>`);
      continue;
    }
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  if (code) blocks.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
  return blocks.join("") || "<p><br></p>";
}

/** Serialize editor HTML back to Markdown so the API continues storing Markdown, not HTML. */
export function editorHtmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const inline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (!(node instanceof Element)) return "";
    const content = Array.from(node.childNodes).map(inline).join("");
    switch (node.tagName.toLowerCase()) {
      case "strong":
      case "b": return content ? `**${content}**` : "";
      case "em":
      case "i": return content ? `*${content}*` : "";
      case "del":
      case "s":
      case "strike": return content ? `~~${content}~~` : "";
      case "code": return `\x60${content}\x60`;
      case "a": {
        const href = (node as HTMLAnchorElement).getAttribute("href") ?? "";
        return href.startsWith("https://") || href.startsWith("http://") ? `[${content}](${href})` : content;
      }
      case "br": return "\n";
      default: return content;
    }
  };

  const blocks = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (!(node instanceof Element)) return "";
    const tag = node.tagName.toLowerCase();
    if (tag === "ul" || tag === "ol") {
      const items = Array.from(node.children)
        .filter((child) => child.tagName.toLowerCase() === "li")
        .map((li, index) => {
          const text = Array.from(li.childNodes).map((child) => child instanceof Element && ["ul", "ol"].includes(child.tagName.toLowerCase()) ? blocks(child) : inline(child)).join("").trim();
          const prefix = tag === "ol" ? `${index + 1}. ` : "- ";
          return prefix + text;
        });
      return items.join("\n") + "\n\n";
    }
    if (tag === "pre") return "```\n" + (node.textContent ?? "") + "\n```\n\n";
    if (/^h[1-6]$/.test(tag)) return `${"#".repeat(Number(tag[1]))} ${Array.from(node.childNodes).map(inline).join("")}\n\n`;
    if (tag === "blockquote") return `> ${Array.from(node.childNodes).map((child) => child instanceof Element && child.tagName.toLowerCase() === "p" ? Array.from(child.childNodes).map(inline).join("") : inline(child)).join("")}\n\n`;
    if (tag === "p" || tag === "div") return Array.from(node.childNodes).map(inline).join("").trim() ? `${Array.from(node.childNodes).map(inline).join("").trim()}\n\n` : "";
    return Array.from(node.childNodes).map(blocks).join("");
  };

  return Array.from(doc.body.childNodes).map(blocks).join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function NoteEditor({
  note,
  onClose,
  onSave,
}: {
  note: Note | null;
  onClose: () => void;
  onSave: (data: NotePayload) => Promise<void>;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [tags, setTags] = useState(note?.tags.join(", ") ?? "");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  const initialHtml = useMemo(() => markdownToEditorHtml(note?.content ?? ""), [note?._id]);

  function syncContent() {
    if (editorRef.current) setContent(editorHtmlToMarkdown(editorRef.current.innerHTML));
  }

  function command(name: string, value?: string) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    document.execCommand(name, false, value);
    syncContent();
  }

  function onEditorKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    const shortcut = event.code === "Digit7" ? "7" : event.code === "Digit8" ? "8" : key;
    const commands: Record<string, () => void> = {
      b: () => command("bold"),
      i: () => command("italic"),
      k: () => {
        const url = window.prompt("Enter the link URL (https://…)");
        if (url && /^https?:\/\//i.test(url)) command("createLink", url);
      },
      "7": () => command("insertOrderedList"),
      "8": () => command("insertUnorderedList"),
    };
    const action = commands[shortcut];
    if (action && (shortcut !== "7" && shortcut !== "8" || event.shiftKey)) {
      event.preventDefault();
      action();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    // Insert plain text only: pasted markup cannot inject arbitrary HTML into the editor.
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    syncContent();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    syncContent();
    const latestContent = editorRef.current && !preview
      ? editorHtmlToMarkdown(editorRef.current.innerHTML)
      : content;
    if (!title.trim() || !latestContent.trim()) return;
    setBusy(true);
    setError("");
    try {
      await onSave({
        title: title.trim(),
        content: latestContent,
        tags: [...new Set(tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 10),
      });
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || "Unable to save note.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="editor" onSubmit={submit}>
        <header className="editorhead">
          <div>
            <span className="eyebrow">{note ? "REFINE YOUR THOUGHT" : "CAPTURE A THOUGHT"}</span>
            <h2>{note ? "Edit note" : "New note"}</h2>
          </div>
          <button type="button" className="icon" aria-label="Close editor" onClick={onClose}><X /></button>
        </header>
        <input aria-label="Note title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="Give this note a title…" required />
        <div className="editorbar" role="toolbar" aria-label="Text formatting">
          <button type="button" title="Bold (Ctrl+B)" aria-label="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => command("bold")}><Bold size={16} /></button>
          <button type="button" title="Italic (Ctrl+I)" aria-label="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => command("italic")}><Italic size={16} /></button>
          <button type="button" title="Strikethrough" aria-label="Strikethrough" onMouseDown={(event) => event.preventDefault()} onClick={() => command("strikeThrough")}><Strikethrough size={16} /></button>
          <button type="button" title="Heading" aria-label="Heading" onMouseDown={(event) => event.preventDefault()} onClick={() => command("formatBlock", "h2")}><Heading2 size={16} /></button>
          <button type="button" title="Bulleted list (Ctrl+Shift+8)" aria-label="Bulleted list" onMouseDown={(event) => event.preventDefault()} onClick={() => command("insertUnorderedList")}><List size={16} /></button>
          <button type="button" title="Numbered list (Ctrl+Shift+7)" aria-label="Numbered list" onMouseDown={(event) => event.preventDefault()} onClick={() => command("insertOrderedList")}><ListOrdered size={16} /></button>
          <button type="button" title="Quote" aria-label="Quote" onMouseDown={(event) => event.preventDefault()} onClick={() => command("formatBlock", "blockquote")}><Quote size={16} /></button>
          <button type="button" title="Inline code" aria-label="Inline code" onMouseDown={(event) => event.preventDefault()} onClick={() => command("formatBlock", "pre")}><Code size={16} /></button>
          <button type="button" title="Link (Ctrl+K)" aria-label="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={() => {
            const url = window.prompt("Enter the link URL (https://…)");
            if (url && /^https?:\/\//i.test(url)) command("createLink", url);
          }}><Link2 size={16} /></button>
          <span style={{ flex: 1 }} />
          <button type="button" aria-pressed={preview} onClick={() => { syncContent(); setPreview((value) => !value); }}>{preview ? "Write" : "Preview"}</button>
        </div>
        {preview ? (
          <div className="preview" aria-label="Note preview"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content || "Nothing to preview."}</ReactMarkdown></div>
        ) : (
          <div
            ref={editorRef}
            className="editor-surface"
            role="textbox"
            aria-label="Note content"
            aria-multiline="true"
            contentEditable
            suppressContentEditableWarning
            dangerouslySetInnerHTML={{ __html: initialHtml }}
            onInput={syncContent}
            onBlur={syncContent}
            onKeyDown={onEditorKeyDown}
            onPaste={handlePaste}
            data-placeholder="Start writing… Select text and use the toolbar or Ctrl+B / Ctrl+I."
          />
        )}
        <label className="eyebrow">TAGS
          <input aria-label="Note tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="work, ideas, reading (comma separated)" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <footer className="editorfoot">
          <small className="muted">{content.length.toLocaleString()} / 20,000 characters</small>
          <button className="primary" type="submit" disabled={busy || !title.trim() || !(content.trim() || (editorRef.current?.innerText ?? "").trim())}>
            <Save size={16} />{busy ? "Saving…" : "Save note"}
          </button>
        </footer>
      </form>
    </div>
  );
}
