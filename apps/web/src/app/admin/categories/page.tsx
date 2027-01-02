'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/components/ui/providers';
import { CategoryItem, courseMatchesCategory, useCourseStore } from '@/store/courseStore';
import { IconCategories, IconPlus } from '@/lib/admin/icons';
import { CategoryIcon } from '@/components/categories/CategoryIcon';

export default function AdminCategoriesPage() {
  const { tr } = useI18n();
  const { courses, categories, initialized, syncError, addCategory, updateCategory, deleteCategory, initialize } = useCourseStore();
  const loading = !initialized;
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { void initialize(); }, [initialize]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setIcon('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setIcon(cat.icon);
    setIsActive(cat.isActive);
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
      const updates = {
        name: name.trim(),
        slug: normalizedSlug,
        description: description.trim(),
        icon: icon.trim(),
        orderIndex: editing ? editing.orderIndex : categories.length,
        isActive,
      };
      const result = editing
        ? await updateCategory(editing.id, updates)
        : await addCategory(updates);
      if (!result.success) throw new Error(result.message);
      setModalOpen(false);
      setNotice({ text: tr('Yo‘nalish saqlandi.', 'Направление сохранено.', 'Learning track saved.'), type: 'success' });
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'Save failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    const assignedCount = courses.filter(course => courseMatchesCategory(course, cat.id)).length;
    if (assignedCount > 0) {
      setNotice({
        text: tr(
          `Avval ${assignedCount} ta kursni boshqa yo‘nalishga o‘tkazing.`,
          `Сначала переместите ${assignedCount} курсов в другое направление.`,
          `Move the ${assignedCount} assigned course(s) to another track before deleting this one.`,
        ),
        type: 'error',
      });
      return;
    }
    if (!confirm(tr(`"${cat.name}" yo‘nalishini o‘chirmoqchimisiz?`, `Удалить направление «${cat.name}»?`, `Delete learning track "${cat.name}"?`))) return;
    const result = await deleteCategory(cat.id);
    setNotice({
      text: result.success ? tr('Yo‘nalish o‘chirildi.', 'Направление удалено.', 'Learning track deleted.') : result.message,
      type: result.success ? 'success' : 'error',
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <IconCategories className="text-neon-cyan" width={26} height={26} />
            <span>{tr('Yo‘nalishlar', 'Направления', 'Learning tracks')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr('Kurslarni yo‘nalish va dasturlash tillari bo‘yicha guruhlang.', 'Группируйте курсы по направлениям и технологиям.', 'Organize courses by topic and programming track.')}
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2.5 text-xs font-bold text-white shadow-lg w-fit"
        >
          <IconPlus width={15} height={15} />
          <span>{tr('Yo‘nalish qo‘shish', 'Добавить направление', 'Add learning track')}</span>
        </button>
      </div>

      {notice && (
        <div className={`rounded-xl border px-4 py-3 text-xs font-medium ${notice.type === 'success' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
          {notice.text}
        </div>
      )}

      {syncError && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">{syncError}</p>}
      {loading ? (
        <p className="text-xs text-slate-400">{tr('Yuklanmoqda...', 'Загрузка...', 'Loading...')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(cat => {
            const count = courses.filter(course => courseMatchesCategory(course, cat.id)).length;
            return (
              <div key={cat.id} className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CategoryIcon icon={cat.icon} name={cat.name} className="h-10 w-10 text-xl" />
                    <div>
                      <h3 className="text-sm font-bold text-white">{cat.name}</h3>
                      <p className="font-mono text-[10px] text-slate-400">/{cat.slug}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${cat.isActive ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/15 text-slate-400'}`}>
                    {cat.isActive ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 min-h-[32px]">{cat.description || '—'}</p>
                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="text-slate-400">{count} {tr('ta kurs', 'курсов', 'courses')} · {tr('tartib', 'порядок', 'order')} {cat.orderIndex + 1}</span>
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
              {tr('Hozircha yo‘nalishlar yo‘q.', 'Направлений пока нет.', 'No learning tracks created yet.')}
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d132b] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <h2 className="text-base font-bold text-white">
                {editing ? tr('Yo‘nalishni tahrirlash', 'Редактировать направление', 'Edit learning track') : tr('Yangi yo‘nalish', 'Новое направление', 'New learning track')}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <label className="block space-y-1 text-slate-300">
                <span>{tr('Yo‘nalish nomi', 'Название направления', 'Track name')} *</span>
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
                  <span>{tr('Logo URL (https://...)', 'URL логотипа (https://...)', 'Logo URL (https://...)')}</span>
                  <span className="flex items-center gap-2">
                    <input value={icon} onChange={e => setIcon(e.target.value)} placeholder="https://example.com/logo.png" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white" />
                    <CategoryIcon icon={icon} name={name} className="h-10 w-10 text-xl" />
                  </span>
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
