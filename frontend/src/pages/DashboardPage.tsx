import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDownUp,
  FileText,
  Layers3,
  Moon,
  Pin,
  PinOff,
  Plus,
  Search,
  Sun,
  Trash2,
  UserRound,
  Pencil,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "../context/AuthContext";
import { NoteEditor } from "../components/NoteEditor";
import { ProfileModal } from "../components/ProfileModal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import api from "../services/api";
import type { Note, NotePage } from "../types";
export function DashboardPage() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState("newest");
  const [archived, setArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [profile, setProfile] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get("/notes", {
        params: {
          q: search || undefined,
          tag: tag || undefined,
          page,
          limit: 12,
          archived: String(archived),
          sort,
        },
      });
      const data = r.data.data as NotePage;
      setNotes(data.items);
      setPages(Math.max(1, data.pagination.pages));
      setTotal(data.pagination.total);
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Unable to load notes. Is the backend running?",
      );
    } finally {
      setLoading(false);
    }
  }, [search, tag, page, archived, sort]);
  useEffect(() => {
    void load();
  }, [load]);
  const tags = [...new Set(notes.flatMap((n) => n.tags))].sort();
  async function save(data: {
    title: string;
    content: string;
    tags: string[];
  }) {
    if (editing) await api.patch("/notes/" + editing._id, data);
    else await api.post("/notes", data);
    setEditor(false);
    setEditing(null);
    await load();
  }
  async function patch(
    note: Note,
    change: Partial<Pick<Note, "pinned" | "archived">>,
  ) {
    await api.patch("/notes/" + note._id, change);
    await load();
  }
  async function remove(note: Note) {
    await api.delete("/notes/" + note._id);
    setDeleteTarget(null);
    await load();
  }
  function edit(note: Note | null) {
    setEditing(note);
    setEditor(true);
  }
  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="brand">
          <span className="mark">
            <Layers3 size={18} />
          </span>{" "}
          notesmesh
        </div>
        <div className="navlabel">WORKSPACE</div>
        <button
          className={"nav" + (!archived ? " active" : "")}
          onClick={() => {
            setArchived(false);
            setPage(1);
          }}
        >
          <FileText size={17} /> All notes{" "}
          <span style={{ marginLeft: "auto" }}>{!archived ? total : ""}</span>
        </button>
        <button
          className={"nav" + (archived ? " active" : "")}
          onClick={() => {
            setArchived(true);
            setPage(1);
          }}
        >
          <Archive size={17} /> Archive
        </button>
        <div className="navlabel">YOUR TAGS</div>
        {tags.map((t) => (
          <button
            key={t}
            className={"nav" + (tag === t ? " active" : "")}
            onClick={() => {
              setTag(tag === t ? "" : t);
              setPage(1);
            }}
          >
            #{t}
          </button>
        ))}
        <div className="sideuser">
          <span className="avatar">{user?.name.slice(0, 1).toUpperCase()}</span>
          <span>{user?.name}</span>
          <button title="Profile" onClick={() => setProfile(true)}>
            <UserRound size={17} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <span className="muted">
            Workspace / <strong>{archived ? "Archive" : "All notes"}</strong>
          </span>
          <div className="topactions">
            <button
              onClick={() => {
                const next =
                  document.documentElement.dataset.theme === "light"
                    ? "dark"
                    : "light";
                document.documentElement.dataset.theme = next;
                localStorage.setItem("notesmesh-theme", next);
              }}
            >
              {document.documentElement.dataset.theme === "light" ? (
                <Moon size={16} />
              ) : (
                <Sun size={16} />
              )}
            </button>
            <button onClick={() => setProfile(true)}>
              <UserRound size={16} />
            </button>
          </div>
        </header>
        <section className="content">
          <div className="heading">
            <div>
              <span className="eyebrow">YOUR THINKING SPACE</span>
              <h1>{archived ? "Archived notes" : "Your notes"}.</h1>
              <p>
                {archived
                  ? "A quiet shelf for notes you've put away."
                  : "Every thought has a place to land."}
              </p>
            </div>
            <button className="primary" onClick={() => edit(null)}>
              <Plus size={17} /> New note
            </button>
          </div>
          <div className="toolbar">
            <label className="search">
              <Search size={17} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your notes…"
              />
            </label>
            <div className="filters">
              <select
                aria-label="Filter by tag"
                value={tag}
                onChange={(e) => {
                  setTag(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All tags</option>
                {tags.map((t) => (
                  <option key={t} value={t}>
                    #{t}
                  </option>
                ))}
              </select>
              <button
                className="nav"
                onClick={() =>
                  setSort((v) => (v === "newest" ? "oldest" : "newest"))
                }
              >
                <ArrowDownUp size={15} />
                {sort === "newest" ? "Newest" : "Oldest"}
              </button>
            </div>
          </div>
          {error && (
            <p className="error">
              {error} <button onClick={() => void load()}>Retry</button>
            </p>
          )}
          {loading ? (
            <div className="spinner">Loading your notes…</div>
          ) : notes.length ? (
            <>
              <div className="grid">
                {notes.map((note) => (
                  <article className="card" key={note._id}>
                    <div className="cardmeta">
                      <span>
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                      {note.pinned && <span>📌 PINNED</span>}
                    </div>
                    <button
                      className="icon"
                      style={{ textAlign: "left", padding: 0 }}
                      onClick={() => edit(note)}
                    >
                      <h3>{note.title}</h3>
                    </button>
                    <div className="cardbody">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {note.content}
                      </ReactMarkdown>
                    </div>
                    <div className="tags">
                      {note.tags.map((t) => (
                        <span className="tag" key={t}>
                          #{t}
                        </span>
                      ))}
                    </div>
                    <div className="actions">
                      <button title="Edit" onClick={() => edit(note)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        title="Pin or unpin"
                        onClick={() =>
                          void patch(note, { pinned: !note.pinned })
                        }
                      >
                        {note.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                      </button>
                      <button
                        title="Archive or restore"
                        onClick={() =>
                          void patch(note, { archived: !note.archived })
                        }
                      >
                        {note.archived ? (
                          <ArchiveRestore size={15} />
                        ) : (
                          <Archive size={15} />
                        )}
                      </button>
                      <button title="Delete" onClick={() => setDeleteTarget(note)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="pagination">
                <span>{total} notes</span>
                <div>
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>{" "}
                  Page {page} of {pages}
                  <button
                    disabled={page >= pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="empty">
              <FileText size={30} />
              <h3>
                {search || tag
                  ? "No matching notes"
                  : archived
                    ? "Nothing archived"
                    : "Your page is still blank"}
              </h3>
              <p>
                {search || tag
                  ? "Try changing your search or filters."
                  : "Start with one thought. You can shape it later."}
              </p>
              {!archived && !search && (
                <button className="primary" onClick={() => edit(null)}>
                  <Plus size={16} /> Create your first note
                </button>
              )}
            </div>
          )}
          <footer className="pagination">
            <span>NOTESMESH</span>
            <span>YOUR THOUGHTS, CONNECTED.</span>
          </footer>
        </section>
      </main>
      {editor && (
        <NoteEditor
          note={editing}
          onClose={() => {
            setEditor(false);
            setEditing(null);
          }}
          onSave={save}
        />
      )}
      {profile && <ProfileModal onClose={() => setProfile(false)} />}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this note?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete note"
        tone="danger"
        purpose="delete"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) return remove(deleteTarget);
        }}
      />
    </div>
  );
}
