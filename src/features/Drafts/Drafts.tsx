import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  FileText,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Loading from "../../components/Loading";
import { useDrafts } from "../../hooks/useDrafts";
import type { Draft } from "./types/draftTypes";

type SaveState = "saved" | "pending" | "saving" | "error";

const getCurrentTimestamp = () => Date.now();
const createDraftId = () => crypto.randomUUID();

const formatDate = (timestamp: number) => {
  if (!Number.isFinite(timestamp)) return "Recently updated";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
};

const getPreview = (content: string) =>
  content.trim().replace(/\s+/g, " ") || "No notes yet";

const Drafts = () => {
  const { drafts, loading, addDraft, updateDraft, removeDraft } = useDrafts();
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [actionError, setActionError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftsRef = useRef(drafts);
  const updateDraftRef = useRef(updateDraft);
  const editorRef = useRef({ activeDraftId, title, content });

  const sortedDrafts = useMemo(
    () => [...drafts].sort((a, b) => b.updatedAt - a.updatedAt),
    [drafts]
  );
  const filteredDrafts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sortedDrafts;

    return sortedDrafts.filter(
      (draft) =>
        draft.title.toLowerCase().includes(query) ||
        draft.content.toLowerCase().includes(query)
    );
  }, [search, sortedDrafts]);
  const activeDraft = drafts.find((draft) => draft.id === activeDraftId) ?? null;
  const hasChanges =
    activeDraft !== null &&
    (title !== activeDraft.title || content !== activeDraft.content);
  const isConfirmingActiveDelete = confirmDeleteId === activeDraftId;

  useEffect(() => {
    draftsRef.current = drafts;
    updateDraftRef.current = updateDraft;
    editorRef.current = { activeDraftId, title, content };
  }, [activeDraftId, content, drafts, title, updateDraft]);

  useEffect(() => {
    if (!hasChanges || !activeDraft || isConfirmingActiveDelete) return;

    const draftToSave: Draft = {
      ...activeDraft,
      title,
      content,
      updatedAt: getCurrentTimestamp(),
    };

    saveTimer.current = setTimeout(() => {
      setSaveState("saving");
      void updateDraftRef.current(draftToSave).then(
        () => setSaveState("saved"),
        (error: unknown) => {
          console.error("Failed to save draft:", error);
          setSaveState("error");
        }
      );
    }, 700);

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [activeDraft, content, hasChanges, isConfirmingActiveDelete, title]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);

      const currentEditor = editorRef.current;
      const draft = draftsRef.current.find(
        (item) => item.id === currentEditor.activeDraftId
      );

      if (
        draft &&
        (draft.title !== currentEditor.title ||
          draft.content !== currentEditor.content)
      ) {
        void updateDraftRef.current({
          ...draft,
          title: currentEditor.title,
          content: currentEditor.content,
          updatedAt: Date.now(),
        }).catch((error: unknown) => {
          console.error("Failed to save draft when leaving the page:", error);
        });
      }
    },
    []
  );

  const saveCurrentDraft = async (): Promise<boolean> => {
    if (!activeDraft || !hasChanges) return true;

    if (saveTimer.current) clearTimeout(saveTimer.current);
    const draftToSave: Draft = {
      ...activeDraft,
      title,
      content,
      updatedAt: getCurrentTimestamp(),
    };

    setSaveState("saving");
    try {
      await updateDraft(draftToSave);
      setSaveState("saved");
      return true;
    } catch (error) {
      console.error("Failed to save draft:", error);
      setSaveState("error");
      setActionError("Your changes could not be saved. Please try again.");
      return false;
    }
  };

  const selectDraft = async (draft: Draft) => {
    if (!(await saveCurrentDraft())) return;
    setActionError("");
    setActiveDraftId(draft.id);
    setTitle(draft.title);
    setContent(draft.content);
    setSaveState("saved");
  };

  const createDraft = async () => {
    if (!(await saveCurrentDraft())) return;

    const now = getCurrentTimestamp();
    const newDraft: Draft = {
      id: createDraftId(),
      title: "Untitled draft",
      content: "",
      createdAt: now,
      updatedAt: now,
    };

    setActionError("");
    try {
      await addDraft(newDraft);
      setActiveDraftId(newDraft.id);
      setTitle(newDraft.title);
      setContent(newDraft.content);
      setSaveState("saved");
    } catch (error) {
      console.error("Failed to create draft:", error);
      setActionError("This draft could not be created. Please try again.");
    }
  };

  const deleteDraft = async (draft: Draft) => {
    if (draft.id === activeDraftId && saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    setActionError("");
    try {
      await removeDraft(draft.id);
      setConfirmDeleteId(null);
      if (activeDraftId === draft.id) {
        const nextDraft = sortedDrafts.find((item) => item.id !== draft.id);
        setActiveDraftId(nextDraft?.id ?? null);
        setTitle(nextDraft?.title ?? "");
        setContent(nextDraft?.content ?? "");
      }
    } catch (error) {
      console.error("Failed to delete draft:", error);
      setActionError("This draft could not be deleted. Please try again.");
    }
  };

  if (loading) {
    return <Loading fullScreen={false} text="Loading your drafts..." />;
  }

  return (
    <main className="space-y-6 pb-24 md:pb-0">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-sm font-medium text-[var(--accent)]">
            Your private workspace
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Financial drafts
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
            Capture thoughts, plans, and context about your financial status.
            Your drafts are private and separate from your transactions.
          </p>
        </div>

        <Button
          onClick={() => void createDraft()}
          leftIcon={<Plus className="h-4 w-4" />}
          className="w-full sm:w-auto"
        >
          New draft
        </Button>
      </header>

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--expense-border)] bg-[var(--expense-soft)] px-4 py-3 text-sm text-[var(--expense)]"
        >
          {actionError}
        </p>
      )}

      <section className="grid min-h-[min(680px,calc(100vh-15rem))] grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="flex min-h-72 flex-col border-b border-[var(--border)] lg:border-b-0 lg:border-r">
          <div className="border-b border-[var(--border)] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                All drafts
              </h2>
              <span className="rounded-full bg-[var(--surface-elevated)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
                {drafts.length}
              </span>
            </div>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <Input
                aria-label="Search drafts"
                placeholder="Search drafts..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="[&>input]:pl-9"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {filteredDrafts.length > 0 ? (
              filteredDrafts.map((draft) => (
                <article
                  key={draft.id}
                  className={`group rounded-xl border p-3 transition-colors ${
                    draft.id === activeDraftId
                      ? "border-[var(--accent-border)] bg-[var(--accent-soft)]"
                      : "border-transparent hover:bg-[var(--surface-elevated)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void selectDraft(draft)}
                    className="block w-full min-w-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    aria-current={draft.id === activeDraftId ? "true" : undefined}
                  >
                    <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                      {draft.title.trim() || "Untitled draft"}
                    </span>
                    <span className="mt-1 block truncate text-xs text-[var(--text-muted)]">
                      {getPreview(draft.content)}
                    </span>
                    <span className="mt-2 block text-[11px] text-[var(--text-muted)]">
                      {formatDate(draft.updatedAt)}
                    </span>
                  </button>

                  {confirmDeleteId === draft.id ? (
                    <div className="mt-3 flex items-center gap-2">
                      <span className="mr-auto text-xs text-[var(--text-secondary)]">
                        Delete this draft?
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteDraft(draft)}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--expense)] hover:bg-[var(--expense-soft)]"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--surface-active)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${draft.title || "untitled draft"}`}
                      onClick={() => setConfirmDeleteId(draft.id)}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-muted)] opacity-100 transition hover:bg-[var(--expense-soft)] hover:text-[var(--expense)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </article>
              ))
            ) : (
              <div className="px-4 py-12 text-center">
                <FileText className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
                <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                  {search ? "No matching drafts" : "No drafts yet"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {search
                    ? "Try a different title or keyword."
                    : "Create a draft to start capturing your thoughts."}
                </p>
              </div>
            )}
          </div>
        </aside>

        <section className="flex min-h-[420px] min-w-0 flex-col">
          {activeDraft ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-7">
                <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--text-muted)]">
                  {saveState === "saving" ? (
                    <LoaderCircle className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  ) : saveState === "error" ? (
                    <span className="h-2 w-2 rounded-full bg-[var(--expense)]" />
                  ) : (
                    <Check className="h-4 w-4 text-[var(--income)]" />
                  )}
                  <span aria-live="polite">
                    {saveState === "saving"
                      ? "Saving changes..."
                      : saveState === "error"
                        ? "Could not save changes"
                        : saveState === "pending" && hasChanges
                          ? "Unsaved changes"
                          : "All changes saved"}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  Updated {formatDate(activeDraft.updatedAt)}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5 sm:p-7">
                <label
                  htmlFor="draft-title"
                  className="sr-only"
                >
                  Draft title
                </label>
                <input
                  id="draft-title"
                  value={title}
                  onChange={(event) => {
                    setSaveState("pending");
                    setTitle(event.target.value);
                  }}
                  placeholder="Untitled draft"
                  maxLength={120}
                  className="w-full border-0 bg-transparent text-2xl font-semibold tracking-tight text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:ring-0 sm:text-3xl"
                />
                <div className="my-5 border-t border-[var(--border)]" />
                <label
                  htmlFor="draft-content"
                  className="sr-only"
                >
                  Draft notes
                </label>
                <textarea
                  id="draft-content"
                  value={content}
                  onChange={(event) => {
                    setSaveState("pending");
                    setContent(event.target.value);
                  }}
                  placeholder="Write down your financial thoughts, plans, or questions..."
                  className="min-h-72 flex-1 resize-none border-0 bg-transparent text-sm leading-7 text-[var(--text-secondary)] outline-none placeholder:text-[var(--text-muted)] focus:ring-0"
                />
                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
                  <span>
                    Saved to your account; these notes don't change transactions.
                  </span>
                  <span>{content.length} characters</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--accent)]">
                <FileText className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-lg font-semibold text-[var(--text-primary)]">
                Your financial notes, in one place
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
                Keep private notes about goals, upcoming expenses, or questions
                to revisit. Drafts never change your balances or transactions.
              </p>
              <Button
                onClick={() => void createDraft()}
                leftIcon={<Plus className="h-4 w-4" />}
                className="mt-6"
              >
                Create your first draft
              </Button>
            </div>
          )}
        </section>
      </section>
    </main>
  );
};

export default Drafts;
