'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useI18n } from '@/components/ui/providers';
import { toModernUzbek } from '@/lib/utils';
import { ForumCategory, ForumPost, useForumStore } from '@/store/forumStore';
import { getSupabase } from '@/lib/supabase';

const categories: ForumCategory[] = ['general', 'html', 'css', 'javascript', 'python', 'career'];

function categoryName(category: ForumCategory, tr: (uz: string, ru: string, en: string) => string) {
  const names: Record<ForumCategory, [string, string, string]> = {
    general: ['Umumiy', 'Общее', 'General'],
    html: ['HTML', 'HTML', 'HTML'],
    css: ['CSS', 'CSS', 'CSS'],
    javascript: ['JavaScript', 'JavaScript', 'JavaScript'],
    python: ['Python', 'Python', 'Python'],
    career: ['Kasb va tajriba', 'Карьера и опыт', 'Career & experience'],
  };
  return tr(...names[category]);
}

function localizedDate(date: string, language: string) {
  const locale = language === 'uz' ? 'uz-UZ' : language === 'ru' ? 'ru-RU' : 'en-US';
  const formatted = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
  return language === 'uz' ? toModernUzbek(formatted) : formatted;
}

function Author({ name, avatar, date }: { name: string; avatar: string | null; date: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-gradient-to-br from-blue-500 to-purple-600 text-xs font-bold text-white">
        {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : name.trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200">{name}</span>
        <time className="block text-[10px] text-slate-600 dark:text-slate-400">{date}</time>
      </span>
    </div>
  );
}

export default function ForumPage() {
  const { tr, language } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const posts = useForumStore(state => state.posts);
  const replies = useForumStore(state => state.replies);
  const activePostId = useForumStore(state => state.activePostId);
  const loadingPosts = useForumStore(state => state.loadingPosts);
  const loadingReplies = useForumStore(state => state.loadingReplies);
  const saving = useForumStore(state => state.saving);
  const error = useForumStore(state => state.error);
  const initialize = useForumStore(state => state.initialize);
  const selectPost = useForumStore(state => state.selectPost);
  const createPost = useForumStore(state => state.createPost);
  const createReply = useForumStore(state => state.createReply);
  const setSolved = useForumStore(state => state.setSolved);
  const deletePost = useForumStore(state => state.deletePost);
  const deleteReply = useForumStore(state => state.deleteReply);
  const [selectedCategory, setSelectedCategory] = useState<ForumCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [postCategory, setPostCategory] = useState<ForumCategory>('general');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{ type: 'post' | 'reply'; id: string } | null>(null);
  const [reportReason, setReportReason] = useState<'spam' | 'harassment' | 'inappropriate' | 'other'>('other');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const activePost = posts.find(post => post.id === activePostId) || null;
  const postReplies = useMemo(
    () => replies.filter(reply => reply.postId === activePostId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [activePostId, replies],
  );
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return posts.filter(post => (
      (selectedCategory === 'all' || post.category === selectedCategory)
      && (!query || `${post.title} ${post.body} ${post.authorName}`.toLocaleLowerCase().includes(query))
    ));
  }, [posts, search, selectedCategory]);

  const handleCreatePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    const title = postTitle.trim();
    const body = postBody.trim();
    if (title.length < 5 || body.length < 10) {
      setActionError(tr('Sarlavha kamida 5, matn kamida 10 belgidan iborat bo‘lsin.', 'Заголовок должен содержать не менее 5 символов, текст — не менее 10.', 'Use at least 5 characters for the title and 10 for the post.'));
      return;
    }
    try {
      await createPost({ category: postCategory, title, body }, user.id);
      setPostTitle('');
      setPostBody('');
      setComposeOpen(false);
      setActionError(null);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : tr('Mavzuni yuborib bo‘lmadi.', 'Не удалось создать тему.', 'Could not create the topic.'));
    }
  };

  const handleCreateReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !activePost) return;
    const body = replyBody.trim();
    if (body.length < 2) {
      setActionError(tr('Javob kamida 2 ta belgidan iborat bo‘lsin.', 'Ответ должен содержать не менее 2 символов.', 'Replies must be at least 2 characters.'));
      return;
    }
    try {
      await createReply(activePost.id, body, user.id);
      setReplyBody('');
      setActionError(null);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : tr('Javob yuborilmadi.', 'Не удалось отправить ответ.', 'Could not send the reply.'));
    }
  };

  const handleDeletePost = async (post: ForumPost) => {
    if (!confirm(tr('Bu mavzuni va barcha javoblarni o‘chirmoqchimisiz?', 'Удалить эту тему и все ответы?', 'Delete this topic and all its replies?'))) return;
    try {
      await deletePost(post.id);
      setActionError(null);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : tr('Mavzuni o‘chirib bo‘lmadi.', 'Не удалось удалить тему.', 'Could not delete the topic.'));
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!confirm(tr('Ushbu javobni o‘chirmoqchimisiz?', 'Удалить этот ответ?', 'Delete this reply?'))) return;
    try {
      await deleteReply(replyId);
      setActionError(null);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : tr('Javobni o‘chirib bo‘lmadi.', 'Не удалось удалить ответ.', 'Could not delete the reply.'));
    }
  };

  const toggleSolved = async (post: ForumPost) => {
    try {
      await setSolved(post.id, !post.isSolved);
      setActionError(null);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : tr('Mavzu holatini o‘zgartirib bo‘lmadi.', 'Не удалось изменить статус темы.', 'Could not update the topic status.'));
    }
  };

  const submitReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !reportTarget) return;
    try {
      const { error: reportError } = await getSupabase().from('forum_reports').insert({
        reporter_id: user.id,
        post_id: reportTarget.type === 'post' ? reportTarget.id : null,
        reply_id: reportTarget.type === 'reply' ? reportTarget.id : null,
        reason: reportReason,
        details: reportDetails.trim(),
      });
      if (reportError) throw reportError;
      setReportTarget(null);
      setReportDetails('');
      setActionError(null);
    } catch (caught) {
      console.error('Forum kontenti haqida shikoyat yuborilmadi.', caught);
      setActionError(tr('Shikoyat yuborilmadi. Bu kontentni oldin xabar qilgan bo‘lishingiz mumkin.', 'Жалоба не отправлена. Возможно, вы уже сообщали об этом контенте.', 'Report could not be submitted. You may already have reported this content.'));
    }
  };

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-3 py-6 sm:px-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">{tr('CodeHub hamjamiyati', 'Сообщество CodeHub', 'CodeHub community')}</p>
          <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-3xl">
            {tr('Birga o‘rganamiz, birga o‘samiz.', 'Учимся и растём вместе.', 'Learn together. Grow together.')}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            {tr('Savol bering, bilim va tajribangizni ulashing, boshqa dasturchilarga yordam bering.', 'Задавайте вопросы, делитесь знаниями и опытом, помогайте другим разработчикам.', 'Ask questions, share what you know, and help other developers.')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-600 shadow-sm dark:border-white/10 dark:bg-zinc-900/50 dark:text-zinc-400 dark:shadow-none">{posts.length} {tr('mavzu', 'тем', 'topics')}</span>
          {user ? (
            <button type="button" onClick={() => { setComposeOpen(value => !value); setActionError(null); }} className="shrink-0 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800 transition hover:border-indigo-400 hover:bg-indigo-100 dark:border-indigo-400/25 dark:bg-indigo-400/[0.09] dark:text-indigo-200 dark:hover:border-indigo-300/40 dark:hover:bg-indigo-400/[0.14]">
              {composeOpen ? tr('Yopish', 'Закрыть', 'Close') : `+ ${tr('Mavzu yaratish', 'Создать тему', 'Start a discussion')}`}
            </button>
          ) : (
            <Link href="/auth/login" className="shrink-0 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-center text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/25 dark:bg-indigo-400/[0.09] dark:text-indigo-200 dark:hover:bg-indigo-400/[0.14]">
              {tr('Savol berish uchun kiring', 'Войдите, чтобы задать вопрос', 'Sign in to participate')}
            </Link>
          )}
        </div>
      </header>

      {composeOpen && user && (
        <form onSubmit={event => void handleCreatePost(event)} className="mb-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
          <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
            <label className="space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tr('Bo‘lim', 'Раздел', 'Category')}
              <select value={postCategory} onChange={event => setPostCategory(event.target.value as ForumCategory)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-indigo-400/50 dark:border-white/10 dark:bg-[#09090b] dark:text-zinc-100">
                {categories.map(category => <option key={category} value={category}>{categoryName(category, tr)}</option>)}
              </select>
            </label>
            <label className="space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tr('Mavzu sarlavhasi', 'Заголовок темы', 'Topic title')}
              <input value={postTitle} onChange={event => setPostTitle(event.target.value)} minLength={5} maxLength={160} required placeholder={tr('Masalan: JavaScript’da array qanday ishlaydi?', 'Например: Как работают массивы в JavaScript?', 'For example: How do arrays work in JavaScript?')} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-400/50 dark:border-white/10 dark:bg-[#09090b] dark:text-zinc-100" />
            </label>
          </div>
          <label className="block space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {tr('Savol yoki tajribangiz', 'Вопрос или ваш опыт', 'Question or experience')}
            <textarea value={postBody} onChange={event => setPostBody(event.target.value)} minLength={10} maxLength={10000} required rows={5} placeholder={tr('Batafsil yozing: nima sinab ko‘rdingiz, qayerida qiyinchilik bo‘ldi?', 'Опишите подробнее: что вы пробовали и где возникла сложность?', 'Add details: what have you tried, and where did you get stuck?')} className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-400/50 dark:border-white/10 dark:bg-[#09090b] dark:text-zinc-100" />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-600 dark:text-slate-400">{tr('Sarlavha 5–160, matn 10–10 000 belgi.', 'Заголовок: 5–160, текст: 10–10 000 символов.', 'Title: 5–160, post: 10–10,000 characters.')}</p>
            <button type="submit" disabled={saving} className="rounded-xl bg-cyan-100 px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-200 disabled:opacity-50 dark:bg-cyan-400/15 dark:text-cyan-200 dark:hover:bg-cyan-400/25">
              {saving ? tr('Yuborilmoqda...', 'Отправка...', 'Posting...') : tr('Mavzuni joylash', 'Опубликовать', 'Publish topic')}
            </button>
          </div>
        </form>
      )}

      {actionError && (
        <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200">
          <span>{actionError}</span>
          <button type="button" aria-label={tr('Yopish', 'Закрыть', 'Dismiss')} onClick={() => setActionError(null)} className="shrink-0 text-rose-900 dark:text-rose-200">×</button>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200">
          <span>{error === 'FORUM_MIGRATION_REQUIRED'
            ? tr(
              'Forumni yoqish uchun Supabase SQL Editor’da supabase/migrations/20261109000200_community_forum.sql migratsiyasini ishga tushiring.',
              'Чтобы включить форум, выполните миграцию supabase/migrations/20261109000200_community_forum.sql в Supabase SQL Editor.',
              'To enable the forum, run supabase/migrations/20261109000200_community_forum.sql in the Supabase SQL Editor.',
            )
            : error}
          </span>
          <button type="button" onClick={() => void initialize()} className="shrink-0 underline">{tr('Qayta urinish', 'Повторить', 'Retry')}</button>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className={`min-w-0 ${activePost ? 'hidden lg:block' : ''}`}>
          <div className="mb-4 space-y-3">
            <label className="relative block">
              <span className="sr-only">{tr('Forumdan qidirish', 'Поиск по форуму', 'Search the forum')}</span>
              <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m16 16 4 4" />
              </svg>
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder={tr('Savol yoki mavzuni qidiring...', 'Найдите вопрос или тему...', 'Search questions and discussions...')} className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-400/40 dark:border-white/10 dark:bg-zinc-900/50 dark:text-zinc-100" />
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button type="button" onClick={() => setSelectedCategory('all')} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${selectedCategory === 'all' ? 'border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-300/30 dark:bg-indigo-300/10 dark:text-indigo-200' : 'border-slate-300 text-slate-600 hover:text-slate-900 dark:border-white/10 dark:text-slate-400 dark:hover:text-white'}`}>
                {tr('Barchasi', 'Все', 'All')}
              </button>
              {categories.map(category => (
                <button key={category} type="button" onClick={() => setSelectedCategory(category)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${selectedCategory === category ? 'border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-300/30 dark:bg-indigo-300/10 dark:text-indigo-200' : 'border-slate-300 text-slate-600 hover:text-slate-900 dark:border-white/10 dark:text-slate-400 dark:hover:text-white'}`}>
                  {categoryName(category, tr)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {error ? (
              <p className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-zinc-900/40 dark:text-zinc-400 dark:shadow-none">{tr('Forumga ulanish sozlamasini tekshiring.', 'Проверьте подключение форума.', 'Check the forum setup above.')}</p>
            ) : loadingPosts && posts.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-zinc-900/40 dark:text-zinc-400 dark:shadow-none">{tr('Mavzular yuklanmoqda...', 'Загрузка тем...', 'Loading discussions...')}</p>
            ) : filteredPosts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center shadow-sm dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
                <span className="text-3xl" aria-hidden="true">💬</span>
                <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">{tr('Hozircha mavzular yo‘q.', 'Пока нет тем.', 'No discussions yet.')}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{tr('Birinchi savol yoki tajribani siz ulashing.', 'Поделитесь первым вопросом или опытом.', 'Be the first to share a question or experience.')}</p>
              </div>
            ) : filteredPosts.map(post => {
              return (
                <button key={post.id} type="button" onClick={() => { setActionError(null); void selectPost(post.id); }} className={`block w-full rounded-xl border p-4 text-left shadow-sm transition sm:p-5 dark:shadow-none ${activePostId === post.id ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-400/30 dark:bg-indigo-400/[0.06]' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-zinc-900/45 dark:hover:border-white/15 dark:hover:bg-white/[0.025]'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="line-clamp-2 text-sm font-semibold leading-relaxed text-slate-900 dark:text-zinc-100">{post.title}</span>
                    {post.isSolved && <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">{tr('Hal qilindi', 'Решено', 'Solved')}</span>}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{post.body}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="max-w-36 truncate rounded-full border border-slate-300 px-2 py-1 text-[9px] text-slate-600 dark:border-white/10 dark:text-slate-400">{categoryName(post.category, tr)}</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">◌ {post.replyCount} {tr('javob', 'ответов', 'replies')}</span>
                    </div>
                    <Author name={post.authorName} avatar={post.authorAvatar} date={localizedDate(post.updatedAt, language)} />
                  </div>
                </button>
              );
            })}
          </div>
          {posts.length >= 100 && <p className="mt-3 text-center text-[10px] text-slate-600 dark:text-slate-400">{tr('Oxirgi 100 ta mavzu ko‘rsatilyapti.', 'Показаны последние 100 тем.', 'Showing the latest 100 topics.')}</p>}
        </section>

        <section className={`min-w-0 ${activePost ? '' : 'hidden lg:block'} lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:rounded-2xl`}>
          {!activePost ? (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/30 dark:shadow-none">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-300/15 bg-indigo-300/[0.06] text-2xl" aria-hidden="true">✦</span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900 dark:text-zinc-100">{tr('Suhbatni tanlang', 'Выберите обсуждение', 'Choose a discussion')}</h2>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-600 dark:text-slate-400">{tr('Mavzuni ochib javoblarni o‘qing yoki o‘z fikringizni qo‘shing.', 'Откройте тему, чтобы прочитать ответы и поделиться своим мнением.', 'Open a topic to read replies and add your thoughts.')}</p>
            </div>
          ) : (
            <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/60 dark:shadow-[0_20px_70px_rgba(0,0,0,0.2)]">
              <div className="border-b border-slate-200 p-5 sm:p-6 dark:border-white/[0.07]">
                <button type="button" onClick={() => { setActionError(null); void selectPost(null); }} className="mb-4 text-xs font-medium text-indigo-700 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200 lg:hidden">
                  ← {tr('Mavzular ro‘yxatiga', 'К списку тем', 'Back to discussions')}
                </button>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="rounded-full border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-800 dark:border-indigo-300/20 dark:bg-indigo-300/[0.07] dark:text-indigo-200">{categoryName(activePost.category, tr)}</span>
                  {activePost.isSolved && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">✓ {tr('Hal qilindi', 'Решено', 'Solved')}</span>}
                </div>
                <h2 className="mt-4 text-xl font-bold leading-snug text-slate-900 dark:text-zinc-100">{activePost.title}</h2>
                <div className="mt-4"><Author name={activePost.authorName} avatar={activePost.authorAvatar} date={localizedDate(activePost.createdAt, language)} /></div>
                <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">{activePost.body}</p>
                {user && user.id !== activePost.authorId && <button type="button" onClick={() => setReportTarget({ type: 'post', id: activePost.id })} className="mt-4 rounded-lg border border-amber-300 px-3 py-2 text-[10px] font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-300/15 dark:text-amber-200 dark:hover:bg-amber-300/[0.06]">⚑ {tr('Shikoyat qilish', 'Пожаловаться', 'Report')}</button>}
                {user && (user.id === activePost.authorId || user.role === 'admin' || user.role === 'creator') && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-white/[0.07]">
                    {user.id === activePost.authorId && (
                      <button type="button" onClick={() => void toggleSolved(activePost)} className="rounded-lg border border-emerald-600/30 px-3 py-2 text-[10px] font-semibold text-emerald-800 transition hover:bg-emerald-50 dark:border-emerald-400/20 dark:text-emerald-300 dark:hover:bg-emerald-400/10">
                        {activePost.isSolved ? tr('Qayta ochish', 'Переоткрыть', 'Reopen question') : tr('Hal qilindi deb belgilash', 'Отметить решённым', 'Mark as solved')}
                      </button>
                    )}
                    <button type="button" onClick={() => void handleDeletePost(activePost)} className="rounded-lg border border-rose-500/30 px-3 py-2 text-[10px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-400/20 dark:text-rose-300 dark:hover:bg-rose-400/10">
                      {tr('Mavzuni o‘chirish', 'Удалить тему', 'Delete topic')}
                    </button>
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  {tr('Javoblar', 'Ответы', 'Replies')} <span className="ml-1 text-slate-600 dark:text-slate-400">{postReplies.length}</span>
                </h3>
                {loadingReplies ? (
                  <p className="py-6 text-xs text-slate-600 dark:text-slate-400">{tr('Javoblar yuklanmoqda...', 'Загрузка ответов...', 'Loading replies...')}</p>
                ) : postReplies.length === 0 ? (
                  <p className="py-6 text-xs text-slate-600 dark:text-slate-400">{tr('Hali javob yo‘q. Birinchi bo‘lib yordam bering.', 'Ответов пока нет. Помогите первым.', 'No replies yet. Be the first to help.')}</p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {postReplies.map(reply => (
                      <div key={reply.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/[0.07] dark:bg-black/20">
                        <div className="flex items-start justify-between gap-3">
                          <Author name={reply.authorName} avatar={reply.authorAvatar} date={localizedDate(reply.createdAt, language)} />
                          <div className="flex items-center gap-1">
                            {user && user.id !== reply.authorId && <button type="button" onClick={() => setReportTarget({ type: 'reply', id: reply.id })} aria-label={tr('Javob haqida shikoyat', 'Пожаловаться на ответ', 'Report reply')} className="rounded-lg px-2 py-1 text-[10px] text-amber-800 hover:bg-amber-50 dark:text-amber-200 dark:hover:bg-amber-400/10">⚑</button>}
                            {user && (user.id === reply.authorId || user.role === 'admin' || user.role === 'creator') && (
                              <button type="button" onClick={() => void handleDeleteReply(reply.id)} aria-label={tr('Javobni o‘chirish', 'Удалить ответ', 'Delete reply')} className="rounded-lg px-2 py-1 text-xs text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-400/10 dark:hover:text-rose-300">×</button>
                            )}
                          </div>
                        </div>
                        <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-6 text-slate-700 dark:text-slate-300">{reply.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                {user ? (
                  <form onSubmit={event => void handleCreateReply(event)} className="mt-5 border-t border-slate-200 pt-5 dark:border-white/[0.07]">
                    <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="forum-reply">{tr('Javobingiz', 'Ваш ответ', 'Your reply')}</label>
                    <textarea id="forum-reply" value={replyBody} onChange={event => setReplyBody(event.target.value)} maxLength={5000} minLength={2} required rows={3} placeholder={tr('Fikringizni hurmat bilan yozing...', 'Напишите ответ с уважением...', 'Share your thoughts respectfully...')} className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-400/40 dark:border-white/10 dark:bg-[#09090b] dark:text-zinc-100" />
                    <div className="mt-3 flex justify-end">
                      <button type="submit" disabled={saving} className="rounded-xl bg-cyan-100 px-4 py-2.5 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-200 disabled:opacity-50 dark:bg-cyan-400/15 dark:text-cyan-200 dark:hover:bg-cyan-400/25">
                        {saving ? tr('Yuborilmoqda...', 'Отправка...', 'Sending...') : tr('Javob yuborish', 'Отправить ответ', 'Post reply')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/[0.025]">
                    <p className="text-xs text-slate-600 dark:text-slate-400">{tr('Suhbatga qo‘shilish uchun tizimga kiring.', 'Войдите, чтобы участвовать в обсуждении.', 'Sign in to join the discussion.')}</p>
                    <Link href="/auth/login" className="mt-3 inline-flex rounded-lg bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-300 dark:bg-white/10 dark:text-white dark:hover:bg-white/15">{tr('Kirish', 'Войти', 'Sign in')}</Link>
                  </div>
                )}
              </div>
            </article>
          )}
        </section>
      </div>
      {reportTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onMouseDown={event => { if (event.target === event.currentTarget) setReportTarget(null); }}>
          <form role="dialog" aria-modal="true" aria-labelledby="forum-report-title" onSubmit={event => void submitReport(event)} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#09090b]">
            <h2 id="forum-report-title" className="text-lg font-semibold text-slate-900 dark:text-zinc-100">{tr('Kontent haqida shikoyat', 'Пожаловаться на контент', 'Report content')}</h2>
            <label className="mt-4 block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="report-reason">{tr('Sabab', 'Причина', 'Reason')}</label>
            <select id="report-reason" value={reportReason} onChange={event => setReportReason(event.target.value as typeof reportReason)} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100">
              <option value="spam">{tr('Spam', 'Спам', 'Spam')}</option>
              <option value="harassment">{tr('Haqorat yoki ta’qib', 'Оскорбления или травля', 'Harassment')}</option>
              <option value="inappropriate">{tr('Nomaqbul kontent', 'Неприемлемый контент', 'Inappropriate content')}</option>
              <option value="other">{tr('Boshqa', 'Другое', 'Other')}</option>
            </select>
            <label className="mt-4 block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="report-details">{tr('Izoh (ixtiyoriy)', 'Комментарий (необязательно)', 'Details (optional)')}</label>
            <textarea id="report-details" value={reportDetails} onChange={event => setReportDetails(event.target.value)} maxLength={1000} rows={3} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-400/40 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setReportTarget(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 dark:border-white/15 dark:text-slate-300">{tr('Bekor qilish', 'Отмена', 'Cancel')}</button>
              <button type="submit" className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-300/15 dark:text-amber-100">{tr('Shikoyat yuborish', 'Отправить жалобу', 'Submit report')}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
