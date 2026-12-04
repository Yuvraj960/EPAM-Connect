import { useCallback, useEffect, useState } from 'react';
import { Flag, Heart, MessageCircle, Plus, Search, Send, Trash2 } from 'lucide-react';
import { DISCUSSION_CATEGORIES, INITIAL_LOCATIONS, createPostSchema } from '@epam-connect/shared';
import { ApiError, apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ReportModal } from '../components/ReportModal';

interface PostItem {
  id: string;
  title: string;
  content: string;
  location: string;
  category: string;
  author: {
    id: string;
    fullName: string;
    collegeName: string;
    role: string;
  };
  likesCount: number;
  likedByMe: boolean;
  comments: {
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; fullName: string; collegeName: string };
  }[];
  createdAt: string;
}

export function CommunityPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [locationFilter, setLocationFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [showComposer, setShowComposer] = useState(false);
  const [form, setForm] = useState({
    title: '',
    content: '',
    location: 'all',
    category: 'general',
  });
  const [formError, setFormError] = useState('');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [reportPostId, setReportPostId] = useState<string | null>(null);

  const loadPosts = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (locationFilter !== 'all') qs.set('location', locationFilter);
    if (categoryFilter !== 'all') qs.set('category', categoryFilter);
    if (searchQuery.trim()) qs.set('search', searchQuery.trim());

    apiRequest<{ posts: PostItem[] }>(`/api/posts?${qs.toString()}`)
      .then((res) => setPosts(res.posts))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [locationFilter, categoryFilter, searchQuery]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = createPostSchema.safeParse(form);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Check your post fields.');
      return;
    }

    try {
      const res = await apiRequest<{ post: PostItem }>('/api/posts', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setPosts((prev) => [res.post, ...prev]);
      setForm({ title: '', content: '', location: 'all', category: 'general' });
      setShowComposer(false);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Unable to create post.');
    }
  };

  const handleToggleLike = async (postId: string) => {
    const res = await apiRequest<{ likesCount: number; likedByMe: boolean }>(
      `/api/posts/${postId}/like`,
      { method: 'POST' }
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, likesCount: res.likesCount, likedByMe: res.likedByMe } : p
      )
    );
  };

  const handleAddComment = async (postId: string) => {
    const content = (commentInputs[postId] || '').trim();
    if (content.length < 2) return;
    const res = await apiRequest<{ comment: PostItem['comments'][number] }>(
      `/api/posts/${postId}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      }
    );
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, res.comment] } : p))
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleDeletePost = async (postId: string) => {
    await apiRequest(`/api/posts/${postId}`, { method: 'DELETE' });
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Community Discussion Board
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ask questions about relocation, travel buddies, accommodation, and onboarding.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowComposer((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          New Discussion
        </button>
      </div>

      {showComposer && (
        <form
          onSubmit={handleCreatePost}
          className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">Start a Discussion</h2>
          {formError && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>
          )}
          <input
            type="text"
            required
            placeholder="Topic title (e.g. Anyone travelling from Chandigarh to Hyderabad?)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <textarea
            rows={4}
            required
            placeholder="Share details, questions, or tips..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="all">All Locations</option>
              {INITIAL_LOCATIONS.map((l) => (
                <option key={l.slug} value={l.slug}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm capitalize"
            >
              {DISCUSSION_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Publish Post
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-500">Search Discussions</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search topics or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
        </div>

        <div className="w-full sm:w-48">
          <label className="mb-1 block text-xs font-medium text-slate-500">Location</label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="all">All Locations</option>
            {INITIAL_LOCATIONS.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-44">
          <label className="mb-1 block text-xs font-medium text-slate-500">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm capitalize"
          >
            <option value="all">All Categories</option>
            {DISCUSSION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {loading ? (
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No discussions yet. Start the first conversation!
          </div>
        ) : (
          posts.map((post) => (
            <article
              key={post.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold capitalize text-blue-700">
                      {post.category.replace('_', ' ')}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                      {INITIAL_LOCATIONS.find((l) => l.slug === post.location)?.name ||
                        'All Locations'}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">{post.title}</h2>
                  <p className="text-xs text-slate-500">
                    By <span className="font-semibold text-slate-700">{post.author.fullName}</span>{' '}
                    ({post.author.collegeName}) •{' '}
                    {new Date(post.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {user && (post.author.id === user.id || user.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete post"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  {user && post.author.id !== user.id && (
                    <button
                      type="button"
                      onClick={() => setReportPostId(post.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Report post"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {post.content}
              </p>

              <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleToggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    post.likedByMe ? 'text-red-600' : 'text-slate-600 hover:text-red-600'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                  {post.likesCount}
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <MessageCircle className="h-4 w-4" />
                  {post.comments.length} replies
                </span>
              </div>

              {/* Comments */}
              <div className="mt-4 space-y-2.5">
                {post.comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                    <p className="font-semibold text-slate-800">
                      {c.author.fullName}{' '}
                      <span className="font-normal text-slate-500">({c.author.collegeName})</span>
                    </p>
                    <p className="mt-1 text-slate-700">{c.content}</p>
                  </div>
                ))}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={commentInputs[post.id] || ''}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder="Write a reply..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(post.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Send className="h-3.5 w-3.5" /> Reply
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      <ReportModal
        isOpen={Boolean(reportPostId)}
        onClose={() => setReportPostId(null)}
        targetType="post"
        targetId={reportPostId || ''}
        targetLabel="discussion post"
      />
    </div>
  );
}
