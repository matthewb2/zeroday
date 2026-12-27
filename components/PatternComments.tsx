"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  PatternComment,
  createComment,
  deleteComment,
  fetchComments,
  updateComment,
} from "@/lib/patterns";
import { formatKstDate } from "@/lib/dateFormat";

export function PatternComments({ slug }: { slug: string }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<PatternComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newContent, setNewContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchComments(slug);
      setComments(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "댓글을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const canManage = (comment: PatternComment) =>
    !!user && (user.type === "admin" || (comment.authorId != null && user._id === comment.authorId));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createComment(slug, newContent.trim());
      setComments((prev) => [...prev, created]);
      setNewContent("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "댓글 등록에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (comment: PatternComment) => {
    setEditingId(comment.id);
    setEditingContent(comment.content);
  };

  const handleUpdate = async (commentId: number) => {
    if (!editingContent.trim()) return;
    setBusyId(commentId);
    setError(null);
    try {
      const updated = await updateComment(slug, commentId, editingContent.trim());
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
      setEditingId(null);
      setEditingContent("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "댓글 수정에 실패했습니다.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (commentId: number) => {
    if (!window.confirm("댓글을 삭제하시겠습니까?")) return;
    setBusyId(commentId);
    setError(null);
    try {
      await deleteComment(slug, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (editingId === commentId) {
        setEditingId(null);
        setEditingContent("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "댓글 삭제에 실패했습니다.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4 sm:rounded-2xl sm:border sm:border-slate-200 sm:bg-white sm:p-6 sm:shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 sm:border-slate-100 sm:pb-4">
        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
          <i className="bi bi-chat-left-text" aria-hidden="true" />
          댓글
        </h2>
        <span className="text-xs text-slate-500">{comments.length}개</span>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">댓글을 불러오는 중...</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-500">아직 댓글이 없습니다.</p>
      ) : (
        <ul className="divide-y divide-slate-100 sm:divide-y-0 sm:space-y-3">
          {comments.map((comment) => {
            const mine = canManage(comment);
            const isEditing = editingId === comment.id;
            return (
              <li
                key={comment.id}
                className="space-y-2 py-4 first:pt-0 last:pb-0 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-slate-50 sm:p-4 sm:py-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      <i className="bi bi-person-circle" aria-hidden="true" />
                      {comment.authorName ?? "알 수 없음"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="bi bi-clock" aria-hidden="true" />
                      {formatKstDate(comment.createdAtUtc, "full")}
                    </span>
                    {comment.updatedAtUtc !== comment.createdAtUtc && (
                      <span className="text-slate-400">(수정됨)</span>
                    )}
                  </div>
                  {mine && !isEditing && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(comment)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        <i className="bi bi-pencil" aria-hidden="true" />
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        disabled={busyId === comment.id}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-60"
                      >
                        <i className="bi bi-trash" aria-hidden="true" />
                        삭제
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      rows={3}
                      className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none sm:rounded-lg"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdate(comment.id)}
                        disabled={busyId === comment.id || !editingContent.trim()}
                        className="bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 sm:rounded-lg"
                      >
                        {busyId === comment.id ? "저장 중..." : "저장"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingContent("");
                        }}
                        className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:rounded-lg"
                      >
                        취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {comment.content}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && <p className="text-sm text-rose-700">{error}</p>}

      <div className="border-t border-slate-200 pt-4 sm:border-slate-100">
        {user ? (
          <form onSubmit={handleCreate} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">댓글 작성</span>
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                rows={3}
                placeholder="댓글을 입력하세요."
                className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:rounded-lg sm:bg-slate-50 sm:focus:bg-white"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !newContent.trim()}
                className="inline-flex items-center gap-1.5 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 sm:rounded-lg"
              >
                <i className="bi bi-send" aria-hidden="true" />
                {submitting ? "등록 중..." : "댓글 등록"}
              </button>
            </div>
          </form>
        ) : (
          <p className="inline-flex items-center gap-2 text-sm text-slate-600">
            <i className="bi bi-lock" aria-hidden="true" />
            댓글을 작성하려면 로그인해 주세요.
          </p>
        )}
      </div>
    </section>
  );
}
