import { useState, type FormEvent } from "react";
import { Bold, Heading2, Italic, Link2, List, Save, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Note } from "../types";
export function NoteEditor({
  note,
  onClose,
  onSave,
}: {
  note: Note | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    content: string;
    tags: string[];
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [tags, setTags] = useState(note?.tags.join(", ") ?? "");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function wrap(before: string, after = before) {
    const area = document.getElementById(
      "note-body",
    ) as HTMLTextAreaElement | null;
    if (!area) return;
    const start = area.selectionStart,
      end = area.selectionEnd;
    const selected = content.slice(start, end) || "text";
    setContent(
      content.slice(0, start) + before + selected + after + content.slice(end),
    );
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({
        title: title.trim(),
        content,
        tags: [
          ...new Set(
            tags
              .split(",")
              .map((x) => x.trim().toLowerCase())
              .filter(Boolean),
          ),
        ].slice(0, 10),
      });
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Unable to save note.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="editor" onSubmit={submit}>
        <header className="editorhead">
          <div>
            <span className="eyebrow">
              {note ? "REFINE YOUR THOUGHT" : "CAPTURE A THOUGHT"}
            </span>
            <h2>{note ? "Edit note" : "New note"}</h2>
          </div>
          <button type="button" className="icon" onClick={onClose}>
            <X />
          </button>
        </header>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="Give this note a title…"
          required
        />
        <div className="editorbar">
          <button type="button" title="Bold" onClick={() => wrap("**")}>
            <Bold size={16} />
          </button>
          <button type="button" title="Italic" onClick={() => wrap("*")}>
            <Italic size={16} />
          </button>
          <button
            type="button"
            title="Heading"
            onClick={() => setContent((v) => v + "\n## Heading\n")}
          >
            <Heading2 size={16} />
          </button>
          <button
            type="button"
            title="List"
            onClick={() => setContent((v) => v + "\n- List item\n")}
          >
            <List size={16} />
          </button>
          <button
            type="button"
            title="Link"
            onClick={() => wrap("[", "](https://example.com)")}
          >
            <Link2 size={16} />
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={() => setPreview((v) => !v)}>
            {preview ? "Write" : "Preview"}
          </button>
        </div>
        {preview ? (
          <div className="preview">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content || "Nothing to preview."}
            </ReactMarkdown>
          </div>
        ) : (
          <textarea
            id="note-body"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={20000}
            placeholder="Start writing… Markdown is supported."
            required
          />
        )}
        <label className="eyebrow">
          TAGS
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="work, ideas, reading (comma separated)"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <footer className="editorfoot">
          <small className="muted">
            {content.length.toLocaleString()} / 20,000 characters
          </small>
          <button
            className="primary"
            disabled={busy || !title.trim() || !content.trim()}
          >
            <Save size={16} />
            {busy ? "Saving…" : "Save note"}
          </button>
        </footer>
      </form>
    </div>
  );
}
