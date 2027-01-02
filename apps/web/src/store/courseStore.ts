'use client';

import { create } from 'zustand';
import { getSupabase } from '@/lib/supabase';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface ExerciseCheck {
  id: string;
  label: string;
  selector: string;
  type: 'element' | 'text' | 'style';
  expected?: string;
  property?: string;
}

export interface LessonExercise {
  instructions: string;
  checks: ExerciseCheck[];
}

export interface LessonTranslation {
  title?: string;
  description?: string;
  theory?: string;
  starterCode?: string;
  exercise?: {
    instructions?: string;
    checks?: Record<string, { label?: string; expected?: string }>;
  };
  quiz?: Record<string, { question?: string; prompt?: string; options?: string[]; explanation?: string }>;
}

export interface LevelItem {
  id: string;
  kind?: 'lesson' | 'test';
  slug?: string;
  levelIndex: number;
  title: string;
  description: string;
  theory?: string;
  editorLanguage?: 'html' | 'css' | 'javascript' | 'python';
  starterCode?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  videoUrl?: string;
  imageUrl?: string;
  isDraft?: boolean;
  quiz?: QuizQuestion[];
  exercise?: LessonExercise | null;
  translations?: Partial<Record<'en' | 'ru' | 'uz', LessonTranslation>>;
  orderIndex: number;
  lessons?: { id: string; slug: string; title: string; duration?: string }[];
}

export interface CourseItem {
  id: string;
  slug: string;
  languageCode: string;
  iconUrl?: string | null;
  coverImageUrl?: string | null;
  categoryId: string;
  categoryIds: string[];
  categorySlug?: string | null;
  translations?: Partial<Record<'en' | 'ru' | 'uz', { title?: string; description?: string }>>;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  orderIndex: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  levels: LevelItem[];
  deleted?: boolean;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  orderIndex: number;
  isActive: boolean;
}

interface CourseState {
  courses: CourseItem[];
  categories: CategoryItem[];
  initialized: boolean;
  syncError: string | null;
  selectedCategoryId: string | null;
  initialize: () => Promise<void>;
  addCategory: (category: Omit<CategoryItem, 'id'>) => Promise<{ success: boolean; message: string }>;
  updateCategory: (id: string, updates: Partial<CategoryItem>) => Promise<{ success: boolean; message: string }>;
  deleteCategory: (id: string) => Promise<{ success: boolean; message: string }>;
  setSelectedCategoryId: (id: string | null) => Promise<{ success: boolean; message: string }>;
  syncSelectedCategoryPreference: (userId: string) => Promise<void>;
  addCourse: (course: Omit<CourseItem, 'id' | 'createdAt'>) => Promise<{ success: boolean; message: string }>;
  updateCourse: (id: string, updates: Partial<CourseItem>) => Promise<{ success: boolean; message: string }>;
  deleteCourse: (id: string) => Promise<{ success: boolean; message: string }>;
  addLevel: (courseId: string, level: Omit<LevelItem, 'id'>) => Promise<{ success: boolean; message: string }>;
  addLevels: (courseId: string, levels: Omit<LevelItem, 'id'>[]) => Promise<{ success: boolean; message: string }>;
  updateLevel: (courseId: string, levelId: string, updates: Partial<LevelItem>) => Promise<{ success: boolean; message: string }>;
  deleteLevel: (courseId: string, levelId: string) => Promise<{ success: boolean; message: string }>;
  moveLevel: (courseId: string, levelId: string, direction: -1 | 1) => Promise<{ success: boolean; message: string }>;
}

const COLLECTION = 'courses';
const CATEGORY_COLLECTION = 'course_categories';
const SELECTED_CATEGORY_STORAGE_KEY = 'codehub-selected-track';
let courseChannel: ReturnType<ReturnType<typeof getSupabase>['channel']> | null = null;
let initialization: Promise<void> | null = null;

function readCourseData(row: Record<string, unknown>): CourseItem {
  const categoryId = String(row.category_id || '');
  const categoryIds = Array.isArray(row.category_ids)
    ? row.category_ids.filter((id): id is string => typeof id === 'string' && Boolean(id))
    : [];
  const normalizedCategoryIds = categoryIds.length > 0 ? categoryIds : categoryId ? [categoryId] : [];
  const rawLevels = Array.isArray(row.levels) ? row.levels as LevelItem[] : [];
  const usedIds = new Set(rawLevels.map(level => level.id));
  const usedSlugs = new Set(rawLevels.map(level => level.slug).filter((slug): slug is string => Boolean(slug)));
  let nextOrderIndex = 0;
  const levels = [...rawLevels]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .flatMap(level => {
      const { quiz, ...lessonFields } = level;
      const lesson: LevelItem = {
        ...lessonFields,
        kind: level.kind || 'lesson',
        ...(level.kind === 'test' ? { quiz } : { quiz: undefined }),
        levelIndex: nextOrderIndex,
        orderIndex: nextOrderIndex,
      };
      nextOrderIndex += 1;
      if (level.kind === 'test' || !quiz?.length) return [lesson];

      const idBase = `${level.id}-test`;
      let testId = idBase;
      let idSuffix = 2;
      while (usedIds.has(testId)) {
        testId = `${idBase}-${idSuffix}`;
        idSuffix += 1;
      }
      usedIds.add(testId);
      const slugBase = `${level.slug || level.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lesson'}-test`;
      let testSlug = slugBase;
      let slugSuffix = 2;
      while (usedSlugs.has(testSlug)) {
        testSlug = `${slugBase}-${slugSuffix}`;
        slugSuffix += 1;
      }
      usedSlugs.add(testSlug);
      const test: LevelItem = {
        id: testId,
        slug: testSlug,
        kind: 'test',
        levelIndex: nextOrderIndex,
        orderIndex: nextOrderIndex,
        title: `${level.title} — Test`,
        description: '',
        quiz,
        translations: level.translations,
        exercise: null,
      };
      nextOrderIndex += 1;
      return [lesson, test];
    });
  return {
    id: String(row.id),
    slug: String(row.slug),
    languageCode: String(row.language_code),
    iconUrl: typeof row.icon_url === 'string' ? row.icon_url : null,
    coverImageUrl: typeof row.cover_image_url === 'string' ? row.cover_image_url : null,
    categoryId: normalizedCategoryIds[0] || categoryId,
    categoryIds: normalizedCategoryIds,
    categorySlug: typeof row.category_slug === 'string' ? row.category_slug : null,
    title: String(row.title),
    description: String(row.description || ''),
    difficulty: row.difficulty as CourseItem['difficulty'],
    orderIndex: Number(row.order_index),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    levels,
    translations: row.translations as CourseItem['translations'],
    deleted: Boolean(row.deleted),
  };
}

export function courseMatchesCategory(
  course: Pick<CourseItem, 'categoryId'> & { categoryIds?: string[] | null },
  categoryId: string,
) {
  return Boolean(course.categoryIds?.includes(categoryId) || course.categoryId === categoryId);
}

function readCategoryData(row: Record<string, unknown>): CategoryItem {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ''),
    icon: String(row.icon ?? '💻'),
    orderIndex: Number(row.order_index || 0),
    isActive: Boolean(row.is_active),
  };
}

function supabaseError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === '42501' || code === 'PGRST301') return 'Supabase ruxsat bermadi. Administrator roli va RLS migration sozlamalarini tekşiring.';
  return `Supabase ma’lumotni saqlay olmadi: ${(error as { message?: string })?.message || 'Ulaşiş yoki baza sozlamalarini tekşiring.'}`;
}

let supportsExtendedCourseColumns: boolean | null = null;

function courseRow(course: CourseItem, includeExtended = false) {
  const categoryIds = course.categoryIds?.length ? course.categoryIds : course.categoryId ? [course.categoryId] : [];
  const base: Record<string, unknown> = {
    id: course.id,
    slug: course.slug,
    language_code: course.languageCode,
    icon_url: course.iconUrl || null,
    category_id: categoryIds[0] || course.categoryId,
    category_ids: categoryIds,
    title: course.title,
    description: course.description,
    difficulty: course.difficulty,
    order_index: course.orderIndex,
    is_active: course.isActive,
    deleted: Boolean(course.deleted),
    levels: course.levels || [],
    translations: course.translations || null,
  };
  if (includeExtended) {
    base.cover_image_url = course.coverImageUrl || null;
    base.category_slug = course.categorySlug || null;
    base.updated_at = new Date().toISOString();
  }
  return base;
}

async function fetchCourses() {
  const { data, error } = await getSupabase().from(COLLECTION).select('*').order('order_index');
  if (error) throw error;
  const rows = (data || []) as Record<string, unknown>[];
  if (rows.length > 0 && supportsExtendedCourseColumns === null) {
    supportsExtendedCourseColumns = 'cover_image_url' in rows[0];
  }
  return rows.map(row => readCourseData(row)).filter(course => !course.deleted);
}

async function fetchCategories() {
  const { data, error } = await getSupabase()
    .from(CATEGORY_COLLECTION)
    .select('*')
    .order('order_index', { ascending: true });
  if (error) throw error;
  return ((data || []) as Record<string, unknown>[]).map(readCategoryData);
}

export const useCourseStore = create<CourseState>((set, get) => ({
  courses: [],
  categories: [],
  initialized: false,
  syncError: null,
  selectedCategoryId: null,

  initialize: async () => {
    if (initialization) await initialization;
    if (get().initialized) return;
    if (typeof window !== 'undefined') {
      set({ selectedCategoryId: window.localStorage.getItem(SELECTED_CATEGORY_STORAGE_KEY) });
    }
    initialization = Promise.all([fetchCourses(), fetchCategories()]).then(([courses, categories]) => {
      set({ courses, categories, initialized: true, syncError: null });
      if (!courseChannel && typeof window !== 'undefined') {
        courseChannel = getSupabase().channel('public-courses')
          .on('postgres_changes', { event: '*', schema: 'public', table: COLLECTION }, () => {
            void fetchCourses().then(next => set({ courses: next, syncError: null })).catch(error => {
              set({ syncError: supabaseError(error) });
            });
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: CATEGORY_COLLECTION }, () => {
            void fetchCategories().then(categories => set({ categories, syncError: null })).catch(error => {
              set({ syncError: supabaseError(error) });
            });
          })
          .subscribe(status => {
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
              set({ syncError: 'Supabase real-time obunasi ulanmayapti. Kurslar sahifani yangilaganda qayta yuklanadi.' });
            }
          });
      }
    }).catch(error => {
      set({ courses: [], categories: [], initialized: true, syncError: supabaseError(error) });
    }).finally(() => { initialization = null; });
    return initialization;
  },

  addCategory: async category => {
    try {
      const { data, error } = await getSupabase()
        .from(CATEGORY_COLLECTION)
        .insert({
          name: category.name,
          slug: category.slug,
          description: category.description,
          icon: category.icon,
          order_index: category.orderIndex,
          is_active: category.isActive,
        })
        .select('*')
        .single();
      if (error) throw error;
      set(state => ({
        categories: [...state.categories, readCategoryData(data as Record<string, unknown>)]
          .sort((a, b) => a.orderIndex - b.orderIndex),
        syncError: null,
      }));
      return { success: true, message: 'Yo‘nalish Supabase bazasiga saqlandi.' };
    } catch (error) {
      return { success: false, message: supabaseError(error) };
    }
  },

  updateCategory: async (id, updates) => {
    const current = get().categories.find(category => category.id === id);
    if (!current) return { success: false, message: 'Yo‘nalish topilmadi.' };
    const updated = { ...current, ...updates, id };
    try {
      const { error } = await getSupabase()
        .from(CATEGORY_COLLECTION)
        .update({
          name: updated.name,
          slug: updated.slug,
          description: updated.description,
          icon: updated.icon,
          order_index: updated.orderIndex,
          is_active: updated.isActive,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
      set(state => ({
        categories: state.categories.map(category => category.id === id ? updated : category)
          .sort((a, b) => a.orderIndex - b.orderIndex),
        syncError: null,
      }));
      return { success: true, message: 'Yo‘nalish yangilandi.' };
    } catch (error) {
      return { success: false, message: supabaseError(error) };
    }
  },

  deleteCategory: async id => {
    try {
      const supabase = getSupabase();
      const { count, error: countError } = await supabase
        .from(COLLECTION)
        .select('id', { count: 'exact', head: true })
        .or(`category_id.eq.${id},category_ids.cs.{${id}}`);
      if (countError) throw countError;
      if (count) return { success: false, message: 'Yo‘nalishga biriktirilgan kurslar bor. Avval ularni boshqa yo‘nalishga o‘tkazing.' };
      const { error } = await supabase.from(CATEGORY_COLLECTION).delete().eq('id', id);
      if (error) throw error;
      if (get().selectedCategoryId === id) {
        if (typeof window !== 'undefined') window.localStorage.removeItem(SELECTED_CATEGORY_STORAGE_KEY);
        set({ selectedCategoryId: null });
      }
      set(state => ({
        categories: state.categories.filter(category => category.id !== id),
        syncError: null,
      }));
      return { success: true, message: 'Yo‘nalish o‘chirildi.' };
    } catch (error) {
      return { success: false, message: supabaseError(error) };
    }
  },

  setSelectedCategoryId: async id => {
    set({ selectedCategoryId: id });
    if (typeof window !== 'undefined') {
      if (id) window.localStorage.setItem(SELECTED_CATEGORY_STORAGE_KEY, id);
      else window.localStorage.removeItem(SELECTED_CATEGORY_STORAGE_KEY);
    }
    try {
      const supabase = getSupabase();
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user) return { success: true, message: 'Yo‘nalish tanlovi qurilmada saqlandi.' };
      const { error } = await supabase
        .from('profiles')
        .update({ selected_category_id: id })
        .eq('id', session.user.id);
      if (error) throw error;
      return { success: true, message: 'Yo‘nalish tanlovi profilga saqlandi.' };
    } catch (error) {
      const message = supabaseError(error);
      set({ syncError: message });
      console.error('Tanlangan yo‘nalishni profilga saqlab bo‘lmadi.', error);
      return { success: false, message };
    }
  },

  syncSelectedCategoryPreference: async userId => {
    try {
      if (!get().initialized) await get().initialize();
      const { data, error } = await getSupabase()
        .from('profiles')
        .select('selected_category_id')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw error;
      const localCategoryId = get().selectedCategoryId;
      const validLocalCategoryId = localCategoryId && get().categories.some(category => category.id === localCategoryId)
        ? localCategoryId
        : null;
      const savedCategoryId = typeof data?.selected_category_id === 'string'
        ? data.selected_category_id
        : validLocalCategoryId;
      set({ selectedCategoryId: savedCategoryId });
      if (typeof window !== 'undefined') {
        if (savedCategoryId) window.localStorage.setItem(SELECTED_CATEGORY_STORAGE_KEY, savedCategoryId);
        else window.localStorage.removeItem(SELECTED_CATEGORY_STORAGE_KEY);
      }
      if (!data?.selected_category_id && savedCategoryId) {
        const { error: updateError } = await getSupabase()
          .from('profiles')
          .update({ selected_category_id: savedCategoryId })
          .eq('id', userId);
        if (updateError) throw updateError;
      }
      set({ syncError: null });
    } catch (error) {
      set({ syncError: supabaseError(error) });
      console.error('Foydalanuvchi yo‘nalish tanlovini sinxronlab bo‘lmadi.', error);
    }
  },

  addCourse: async courseData => {
    const id = `course-${courseData.slug}`;
    const categoryIds = courseData.categoryIds?.length
      ? courseData.categoryIds
      : courseData.categoryId ? [courseData.categoryId] : [];
    const newCourse: CourseItem = {
      ...courseData,
      id,
      categoryIds,
      categoryId: categoryIds[0] || courseData.categoryId,
      createdAt: new Date().toISOString(),
      levels: courseData.levels || [],
      deleted: false,
    };
    try {
      const { error } = await getSupabase().from(COLLECTION).insert(courseRow(newCourse, supportsExtendedCourseColumns === true));
      if (error) throw error;
      const courses = [...get().courses.filter(course => course.id !== id), newCourse].sort((a, b) => a.orderIndex - b.orderIndex);
      set({ courses, syncError: null });
      return { success: true, message: 'Kurs Supabase bazasiga saqlandi.' };
    } catch (error) { return { success: false, message: supabaseError(error) }; }
  },

  updateCourse: async (id, updates) => {
    const current = get().courses.find(course => course.id === id);
    if (!current) return { success: false, message: 'Kurs topilmadi.' };
    const categoryIds = updates.categoryIds !== undefined
      ? updates.categoryIds.length
        ? updates.categoryIds
        : [updates.categoryId || current.categoryId].filter(Boolean)
      : updates.categoryId !== undefined && updates.categoryId !== current.categoryId
        ? updates.categoryId ? [updates.categoryId] : []
        : current.categoryIds?.length ? current.categoryIds : current.categoryId ? [current.categoryId] : [];
    const updated = {
      ...current,
      ...updates,
      categoryIds,
      categoryId: categoryIds[0] || updates.categoryId || current.categoryId,
      id,
      deleted: false,
    };
    try {
      const { error } = await getSupabase().from(COLLECTION).upsert(courseRow(updated, supportsExtendedCourseColumns === true));
      if (error) throw error;
      const courses = get().courses.map(course => course.id === id ? updated : course);
      set({ courses, syncError: null });
      return { success: true, message: 'Kurs Supabase bazasida yangilandi.' };
    } catch (error) { return { success: false, message: supabaseError(error) }; }
  },

  deleteCourse: async id => {
    const course = get().courses.find(item => item.id === id);
    if (!course) return { success: false, message: 'Kurs topilmadi.' };
    try {
      const { error } = await getSupabase().from(COLLECTION).update({ deleted: true, is_active: false }).eq('id', id);
      if (error) throw error;
      set({ courses: get().courses.filter(item => item.id !== id), syncError: null });
      return { success: true, message: 'Kurs saytdan olib taşlandi.' };
    } catch (error) { return { success: false, message: supabaseError(error) }; }
  },

  addLevel: async (courseId, levelData) => {
    return get().addLevels(courseId, [levelData]);
  },

  addLevels: async (courseId, levelDataList) => {
    const course = get().courses.find(item => item.id === courseId);
    if (!course) return { success: false, message: 'Kurs topilmadi.' };
    const usedSlugs = new Set(course.levels.map(level => level.slug).filter((slug): slug is string => Boolean(slug)));
    const levels = levelDataList.map((levelData, index) => {
      const baseSlug = (levelData.slug || levelData.title).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `lesson-${course.levels.length + index + 1}`;
      let slug = baseSlug;
      let suffix = 2;
      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      usedSlugs.add(slug);
      const orderIndex = course.levels.length + index;
      return {
        ...levelData,
        id: `lesson-${crypto.randomUUID()}`,
        slug,
        levelIndex: orderIndex,
        orderIndex,
      };
    });
    return get().updateCourse(courseId, { levels: [...course.levels, ...levels] });
  },

  updateLevel: async (courseId, levelId, updates) => {
    const course = get().courses.find(item => item.id === courseId);
    if (!course) return { success: false, message: 'Kurs topilmadi.' };
    return get().updateCourse(courseId, { levels: course.levels.map(level => level.id === levelId ? { ...level, ...updates } : level) });
  },

  deleteLevel: async (courseId, levelId) => {
    const course = get().courses.find(item => item.id === courseId);
    if (!course) return { success: false, message: 'Kurs topilmadi.' };
    return get().updateCourse(courseId, { levels: course.levels.filter(level => level.id !== levelId) });
  },

  moveLevel: async (courseId, levelId, direction) => {
    const course = get().courses.find(item => item.id === courseId);
    if (!course) return { success: false, message: 'Kurs topilmadi.' };
    const levels = [...course.levels].sort((a, b) => a.orderIndex - b.orderIndex);
    const index = levels.findIndex(level => level.id === levelId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= levels.length) return { success: false, message: 'Dars tartibini özgartirib bölmadi.' };
    [levels[index], levels[target]] = [levels[target], levels[index]];
    return get().updateCourse(courseId, { levels: levels.map((level, orderIndex) => ({ ...level, orderIndex, levelIndex: orderIndex })) });
  },

}));
