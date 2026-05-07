import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { Loader2 } from "lucide-react";
import { api } from "../utils/api";
import { useUserAuth } from "../hooks/useUserAuth";
import MDEditor from '@uiw/react-md-editor';

const fetcher = (url) => api.get(url);

// Parse ||texto|| into spoiler spans
function parseSpoilers(text) {
  if (!text) return text;
  return text.replace(/\|\|([^|]+)\|\|/g, '<span class="spoiler" data-spoiler="true">$1</span>');
}

function CommentNode({ comment, replies, isAuthenticated, user, onReplySubmit, seriesId, chapterId }) {
  const [replyDraft, setReplyDraft] = useState("");
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleReply = async () => {
    if (!isAuthenticated) {
      navigate(`/login?next=/series/${seriesId}`);
      return;
    }
    if (!replyDraft.trim()) return;
    setSubmitting(true);
    await onReplySubmit(replyDraft.trim(), comment.id);
    setSubmitting(false);
    setReplyDraft("");
    setShowReplyForm(false);
  };

  const initial = comment.es_anonimo ? "?" : (comment.nombre_visible || "U")[0].toUpperCase();
  const authorName = comment.es_anonimo ? "Anónimo" : (comment.nombre_visible || "Usuario");
  
  const dateStr = comment.fecha_creacion 
    ? new Date(comment.fecha_creacion).toLocaleDateString("es-CL", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })
    : "";

  const badges = comment.insignias ? String(comment.insignias).split(",") : [];

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-white/65 p-4 relative">
      <div className="flex gap-3">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
          {initial}
        </div>
        <div className="flex-1">
          <p className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
            <span className="font-semibold text-slate-600">{authorName}</span>
            {comment.badge_equipada && (
              <span className="flex h-4 items-center justify-center rounded bg-indigo-100 text-[10px] text-indigo-700 font-bold uppercase px-1.5 cursor-help" title={comment.badge_equipada.replace(/-/g, " ")}>
                {comment.badge_nombre || comment.badge_equipada.replace(/-/g, " ")}
              </span>
            )}
            {badges.length > 0 && (
              <span className="flex gap-1">
                {badges.map(b => (
                  <span key={b} title={b.replace("-", " ")} className="flex h-4 w-4 items-center justify-center rounded bg-indigo-50 text-[10px] text-indigo-400 font-bold uppercase cursor-help border border-indigo-100">
                    {b[0]}
                  </span>
                ))}
              </span>
            )}
            <span className="opacity-50">• {dateStr}</span>
          </p>
          <div className="mt-2 text-slate-700 text-sm prose prose-sm prose-slate max-w-none" data-color-mode="light" style={{ backgroundColor: 'transparent' }}>
            <MDEditor.Markdown source={parseSpoilers(comment.contenido)} style={{ backgroundColor: 'transparent', color: 'inherit' }} />
          </div>
          
          <button 
            onClick={() => setShowReplyForm(!showReplyForm)}
            className="text-xs font-semibold text-indigo-600 mt-2 hover:underline"
          >
            Responder
          </button>
        </div>
      </div>

      {showReplyForm && (
        <div className="mt-2 ml-11">
          {isAuthenticated ? (
            <div className="flex flex-col gap-2">
              <div data-color-mode="light">
                <MDEditor
                  value={replyDraft}
                  onChange={(val) => setReplyDraft(val || "")}
                  preview="edit"
                  height={150}
                  textareaProps={{
                    placeholder: `Respondiendo a ${authorName}... (Soporta Markdown, imágenes, links)`,
                  }}
                  className="w-full"
                />
              </div>
              <div className="flex justify-end gap-2 mt-1">
                <button onClick={() => setShowReplyForm(false)} className="text-xs text-slate-500 font-semibold px-2 py-1">Cancelar</button>
                <button
                  onClick={handleReply}
                  disabled={submitting || !replyDraft.trim()}
                  className="rounded-lg bg-indigo-700 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 flex items-center justify-center min-w-[80px]"
                >
                  {submitting ? <Loader2 className="h-3 w-3 animate-spin"/> : "Enviar"}
                </button>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-slate-200 bg-white/60 p-3 text-xs text-slate-600">
              <Link to={`/login?next=/series/${seriesId}`} className="font-semibold text-indigo-700">Inicia sesión</Link> para responder
            </p>
          )}
        </div>
      )}

      {replies && replies.length > 0 && (
        <div className="mt-2 ml-4 sm:ml-8 border-l-2 border-indigo-100/50 pl-2 sm:pl-4 space-y-3">
          {replies.map(reply => (
            <CommentNode 
              key={reply.id} 
              comment={reply} 
              replies={[]} /* limited to 1 depth level requested */
              isAuthenticated={isAuthenticated}
              user={user}
              onReplySubmit={onReplySubmit}
              seriesId={seriesId}
              chapterId={chapterId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Comments({ chapterId, seriesId }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUserAuth();
  const sectionRef = useRef(null);

  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");

  // Spoiler click-to-reveal delegation
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const handler = (e) => {
      const spoiler = e.target.closest('[data-spoiler]');
      if (spoiler) spoiler.classList.toggle('revealed');
    };
    section.addEventListener('click', handler);
    return () => section.removeEventListener('click', handler);
  }, []);

  const { data: commentsData, mutate: mutateComments } = useSWR(
    chapterId ? `/chapters/${chapterId}/comments` : null, fetcher,
    { shouldRetryOnError: false }
  );

  const flatComments = commentsData?.data || [];

  // Transform flat array into tree
  const tree = useMemo(() => {
    const root = [];
    const map = {};
    flatComments.forEach(c => map[c.id] = { ...c, replies: [] });
    flatComments.forEach(c => {
      if (c.parent_id && map[c.parent_id]) {
        map[c.parent_id].replies.push(map[c.id]);
      } else {
        root.push(map[c.id]);
      }
    });
    return root;
  }, [flatComments]);

  const submitComment = async (content, parentId = null) => {
    setCommentError("");
    try {
      await api.post(`/chapters/${chapterId}/comments`, { 
        content, 
        parent_id: parentId 
      });
      await mutateComments();
    } catch (err) {
      setCommentError(err.message || "No se pudo enviar el comentario");
      throw err;
    }
  };

  const handleRootSubmit = async () => {
    if (!isAuthenticated) {
      navigate(`/login?next=/series/${seriesId}`);
      return;
    }
    if (!draft.trim()) return;
    setSubmitting(true);
    try {
      await submitComment(draft.trim(), null);
      setDraft("");
    } catch {
      // Error is set in submitComment
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section ref={sectionRef} className="pp-glass pp-soft-shadow mt-12 rounded-[2rem] p-6 lg:p-8">
      <h2 className="text-2xl font-semibold text-slate-900">
        Comentarios ({flatComments.length})
      </h2>

      {/* Root Comment Input */}
      <div className="mt-5 mb-8">
        {isAuthenticated ? (
          <div className="flex gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-700 text-sm font-bold text-white shadow-sm">
              {(user?.display_name || user?.email || "U")[0].toUpperCase()}
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <div data-color-mode="light">
                <MDEditor
                  value={draft}
                  onChange={(val) => setDraft(val || "")}
                  preview="edit"
                  height={180}
                  textareaProps={{
                    placeholder: "Añadir un comentario... (Soporta Markdown, URLs, imágenes y GIFs)",
                  }}
                  className="w-full"
                />
              </div>
              {commentError && <p className="text-xs text-red-600">{commentError}</p>}
              <div className="flex justify-end">
                <button
                  onClick={handleRootSubmit}
                  disabled={submitting || !draft.trim()}
                  className="rounded-xl flex items-center justify-center min-w-[100px] bg-indigo-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-colors shadow-sm hover:bg-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin"/> : "Comentar"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-slate-200 bg-white/60 p-5 text-center text-sm text-slate-600 shadow-sm">
            <Link to={`/login?next=/series/${seriesId}`} className="font-semibold text-indigo-700 hover:text-indigo-800 transition-colors px-1 py-0.5 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500">
              Inicia sesión
            </Link>{" "}
            para dejar un comentario o responder a otros lectores.
          </p>
        )}
      </div>

      {/* Constraints & Limits message */}
      <h3 className="text-xs tracking-wider uppercase text-slate-400 font-semibold mb-4 border-b border-slate-200/50 pb-2">Hilo de discusion</h3>

      {/* Interleaved Comment List */}
      <div className="space-y-4">
        {tree.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">Sé el primero en comentar. ¡Inicia la conversación!</p>
        ) : (
          tree.map((node) => (
            <CommentNode 
              key={node.id} 
              comment={node} 
              replies={node.replies} 
              isAuthenticated={isAuthenticated}
              user={user}
              onReplySubmit={submitComment}
              seriesId={seriesId}
              chapterId={chapterId}
            />
          ))
        )}
      </div>
    </section>
  );
}
