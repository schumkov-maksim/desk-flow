import type { Comment } from '../types/kanban'

/** Antworten bleiben erhalten, wenn der ursprüngliche Kommentar gelöscht wird. */
export function removeComment(comments: Comment[], commentId: string): Comment[] {
  const comment = comments.find(item => item.id === commentId)
  if (!comment) return comments

  if (comments.some(item => item.parentId === commentId)) {
    return comments.map(item => item.id === commentId ? { ...item, text: '', deleted: true } : item)
  }

  const remaining = comments.filter(item => item.id !== commentId)
  if (comment.parentId && !remaining.some(item => item.parentId === comment.parentId)) {
    return remaining.filter(item => item.id !== comment.parentId || !item.deleted)
  }
  return remaining
}
