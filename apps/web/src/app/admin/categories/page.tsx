'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { useI18n } from '@/components/ui/providers';
import { useCourseStore } from '@/store/courseStore';
import { IconCategories, IconPlus } from '@/lib/admin/icons';

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  order_index: number;
  is_active: boolean;
}

export default function AdminCategoriesPage() {
  const { tr } = useI18n();
  const courses = useCourseStore(state => state.courses);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationMissing, setMigrationMissing] = useState(false);
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#3b82f6');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await getSupabase()
        .from('course_categories')
        .select('*')
        .order('order_index', { ascending: true });
      if (error) {
        if (error.code === '42P01' || error.code === 'PGRST205') {
          setMigrationMissing(true);
        } else {
          setNotice({ text: error.message, type: 'error' });
        }
        return;
      }
      setMigrationMissing(false);
      setCategories((data || []) as CategoryRow[]);
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'Failed to load categories.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadCategories(); }, [loadCategories]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setColor('#3b82f6');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRow) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setColor(cat.color);
    setIsActive(cat.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    if (!name.trim() || !normalizedSlug) {
      setNotice({ text: tr('Nom va slug majburiy.', 'Название и slug обязательны.', 'Name and slug are required.'), type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: normalizedSlug,
        description: description.trim(),
        color,
        is_active: isActive,
        order_index: editing ? editing.order_index : categories.length,
        updated_at: new Date().toISOString(),
      };
      const supabase = getSupabase();
      const { error } = editing
        ? await supabase.from('course_categories').update(payload).eq('id', editing.id)
        : await supabase.from('course_categories').insert(payload);
      if (error) throw error;
      setModalOpen(false);
      setNotice({ text: tr('Kategoriya saqlandi.', 'Категория сохранена.', 'Category saved.'), type: 'success' });
      await loadCategories();
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'Save failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryRow) => {
    if (!confirm(tr(`"${cat.name}" kategoriyasini o‘chirmoqchimisiz?`, `Удалить категорию «${cat.name}»?`, `Delete category "${cat.name}"?`))) return;
    const { error } = await getSupabase().from('course_categories').delete().eq('id', cat.id);
    if (error) {
      setNotice({ text: error.message, type: 'error' });
      return;
    }
    setNotice({ text: tr('Kategoriya o‘chirildi.', 'Категория удалена.', 'Category deleted.'), type: 'success' });
    await loadCategories();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <IconCategories className="text-neon-cyan" width={26} height={26} />
            <span>{tr('Kategoriyalar', 'Категории', 'Categories')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr('Kurslarni yo‘nalish va dasturlash tillari bo‘yicha guruhlang.', 'Группируйте курсы по направлениям и технологиям.', 'Organize courses by topic and programming track.')}
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={migrationMissing}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2.5 text-xs font-bold text-white shadow-lg disabled:opacity-40 w-fit"
        >
          <IconPlus width={15} height={15} />
          <span>{tr('Kategoriya qo‘shish', 'Добавить категорию', 'Add category')}</span>
        </button>
      </div>

      {notice && (
        <div className={`rounded-xl border px-4 py-3 text-xs font-medium ${notice.type === 'success' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
          {notice.text}
        </div>
      )}

      {migrationMissing ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-xs text-amber-200 space-y-2">
          <p className="font-bold text-sm">{tr('SQL migratsiya talab qilinadi', 'Требуется SQL миграция', 'SQL migration required')}</p>
          <p>
            {tr(
              'Kategoriyalar jadvali (public.course_categories) hali yaratilmagan. Supabase SQL Editor’da supabase/migrations/20261226000000_admin_panel_upgrade.sql faylini ishga tushiring.',
              'Таблица категорий (public.course_categories) ещё не создана. Выполните supabase/migrations/20261226000000_admin_panel_upgrade.sql в Supabase SQL Editor.',
              'The public.course_categories table does not exist yet. Run supabase/migrations/20261226000000_admin_panel_upgrade.sql in the Supabase SQL Editor.',
            )}
          </p>
        </div>
      ) : loading ? (
        <p className="text-xs text-slate-400">{tr('Yuklanmoqda...', 'Загрузка...', 'Loading...')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(cat => {
            const count = courses.filter(c => c.categorySlug === cat.slug).length;
            return (
              <div key={cat.id} className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <div>
                      <h3 className="text-sm font-bold text-white">{cat.name}</h3>
                      <p className="font-mono text-[10px] text-slate-400">/{cat.slug}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${cat.is_active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/15 text-slate-400'}`}>
                    {cat.is_active ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 min-h-[32px]">{cat.description || '—'}</p>
                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="text-slate-400">{count} {tr('ta kurs', 'курсов', 'courses')}</span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => openEdit(cat)} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-200 hover:bg-white/10">
                      {tr('Tahrirlash', 'Изменить', 'Edit')}
                    </button>
                    <button type="button" onClick={() => void handleDelete(cat)} className="rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-red-300 hover:bg-red-500/20">
                      {tr('O‘chirish', 'Удалить', 'Delete')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {categories.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-white/10 p-10 text-center text-xs text-slate-400">
              {tr('Hozircha kategoriyalar yo‘q.', 'Категорий пока нет.', 'No categories created yet.')}
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d132b] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <h2 className="text-base font-bold text-white">
                {editing ? tr('Kategoriyani tahrirlash', 'Редактировать категорию', 'Edit category') : tr('Yangi kategoriya', 'Новая категория', 'New category')}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <label className="block space-y-1 text-slate-300">
                <span>{tr('Nomi', 'Название', 'Name')} *</span>
                <input required value={name} onChange={e => setName(e.target.value)} placeholder="Frontend" className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white" />
              </label>
              <label className="block space-y-1 text-slate-300">
                <span>Slug *</span>
                <input required value={slug} onChange={e => setSlug(e.target.value)} placeholder="frontend" className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white" />
              </label>
              <label className="block space-y-1 text-slate-300">
                <span>{tr('Tavsif', 'Описание', 'Description')}</span>
                <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-slate-300">
                  <span>{tr('Rang', 'Цвет', 'Accent color')}</span>
                  <input type="color" value={color} onChange={e => setColor(e.target.value)} className="h-9 w-full rounded-lg border border-white/10 bg-[#060914]" />
                </label>
                <label className="block space-y-1 text-slate-300">
                  <span>{tr('Holati', 'Статус', 'Status')}</span>
                  <select value={isActive ? 'active' : 'hidden'} onChange={e => setIsActive(e.target.value === 'active')} className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white">
                    <option value="active">{tr('Faol', 'Активна', 'Active')}</option>
                    <option value="hidden">{tr('Yashirilgan', 'Скрыта', 'Hidden')}</option>
                  </select>
                </label>
              </div>
              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-slate-300">{tr('Bekor qilish', 'Отмена', 'Cancel')}</button>
                <button type="submit" disabled={saving} className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2 font-bold text-white disabled:opacity-50">{tr('Saqlash', 'Сохранить', 'Save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
