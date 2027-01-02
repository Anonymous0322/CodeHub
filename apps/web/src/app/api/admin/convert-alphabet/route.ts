import { NextResponse } from 'next/server';
import { convertToNewUzbekAlphabet } from '@/lib/uzbekAlphabetConverter';
import { requireAdministrator, getServiceRoleClient } from '@/lib/server/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TableName = 'course_categories' | 'courses';
type DatabaseRow = Record<string, unknown> & { id: string };
type FieldSample = { table: TableName; field: string; before: string; after: string };
type ConversionSummary = { records: number; fields: number; samples: FieldSample[] };

const PAGE_SIZE = 500;
const SAMPLE_LIMIT = 3;

function addSample(
  summary: ConversionSummary,
  table: TableName,
  field: string,
  before: string,
  after: string
) {
  summary.fields += 1;
  if (summary.samples.length < SAMPLE_LIMIT) {
    summary.samples.push({
      table,
      field,
      before: before.length > 140 ? `${before.slice(0, 137)}...` : before,
      after: after.length > 140 ? `${after.slice(0, 137)}...` : after,
    });
  }
}

function convertField(
  value: unknown,
  summary: ConversionSummary,
  table: TableName,
  field: string
): unknown {
  if (typeof value !== 'string') return value;
  const converted = convertToNewUzbekAlphabet(value);
  if (converted !== value) addSample(summary, table, field, value, converted);
  return converted;
}

function convertTextObject(
  value: unknown,
  keys: readonly string[],
  summary: ConversionSummary,
  table: TableName,
  prefix: string
): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const result = { ...source };
  let changed = false;

  for (const key of keys) {
    if (typeof source[key] !== 'string') continue;
    result[key] = convertField(source[key], summary, table, `${prefix}.${key}`);
    if (result[key] !== source[key]) changed = true;
  }

  return changed ? result : null;
}

function convertUzbekTranslation(
  value: unknown,
  summary: ConversionSummary,
  table: TableName,
  prefix: string,
  allowedKeys: readonly string[]
): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return convertTextObject(value, allowedKeys, summary, table, prefix);
}

function convertExercise(
  value: unknown,
  summary: ConversionSummary,
  table: TableName,
  prefix: string
): { value: unknown; changed: boolean } {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return { value, changed: false };
  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = { ...source };
  let changed = false;

  if (typeof source.instructions === 'string') {
    result.instructions = convertField(
      source.instructions,
      summary,
      table,
      `${prefix}.instructions`
    );
    if (result.instructions !== source.instructions) changed = true;
  }
  if (Array.isArray(source.checks)) {
    const checks = source.checks.map((check, index) => {
      if (typeof check !== 'object' || check === null || Array.isArray(check)) return check;
      const checkSource = check as Record<string, unknown>;
      if (typeof checkSource.label !== 'string') return check;
      const label = convertField(
        checkSource.label,
        summary,
        table,
        `${prefix}.checks[${index}].label`
      );
      if (label === checkSource.label) return check;
      changed = true;
      return { ...checkSource, label };
    });
    if (changed) result.checks = checks;
  } else if (typeof source.checks === 'object' && source.checks !== null) {
    const checks: Record<string, unknown> = {};
    for (const [key, check] of Object.entries(source.checks)) {
      if (typeof check !== 'object' || check === null || Array.isArray(check)) {
        checks[key] = check;
        continue;
      }
      const checkSource = check as Record<string, unknown>;
      if (typeof checkSource.label !== 'string') {
        checks[key] = check;
        continue;
      }
      const label = convertField(
        checkSource.label,
        summary,
        table,
        `${prefix}.checks.${key}.label`
      );
      if (label !== checkSource.label) {
        changed = true;
        checks[key] = { ...checkSource, label };
      } else {
        checks[key] = check;
      }
    }
    if (changed) result.checks = checks;
  }
  return { value: changed ? result : value, changed };
}

function convertQuiz(
  value: unknown,
  summary: ConversionSummary,
  table: TableName,
  prefix: string
): { value: unknown; changed: boolean } {
  if (!Array.isArray(value) && (typeof value !== 'object' || value === null))
    return { value, changed: false };
  let changed = false;
  const convertQuestion = (question: unknown, index: string | number) => {
    if (typeof question !== 'object' || question === null || Array.isArray(question))
      return question;
    const source = question as Record<string, unknown>;
    const result = { ...source };
    let questionChanged = false;
    for (const key of ['question', 'explanation'] as const) {
      if (typeof source[key] !== 'string') continue;
      result[key] = convertField(source[key], summary, table, `${prefix}[${index}].${key}`);
      if (result[key] !== source[key]) questionChanged = true;
    }
    if (Array.isArray(source.options)) {
      const options = source.options.map((option, optionIndex) => {
        if (typeof option !== 'string') return option;
        const converted = convertField(
          option,
          summary,
          table,
          `${prefix}[${index}].options[${optionIndex}]`
        );
        if (converted !== option) questionChanged = true;
        return converted;
      });
      if (questionChanged) result.options = options;
    }
    if (questionChanged) changed = true;
    return questionChanged ? result : question;
  };
  if (Array.isArray(value)) {
    const questions = value.map((question, index) => convertQuestion(question, index));
    return { value: changed ? questions : value, changed };
  }
  const questions: Record<string, unknown> = {};
  for (const [key, question] of Object.entries(value)) {
    questions[key] = convertQuestion(question, key);
  }
  return { value: changed ? questions : value, changed };
}

function convertLesson(
  value: unknown,
  summary: ConversionSummary,
  table: TableName,
  prefix: string,
  includeTranslations = true
): { value: unknown; changed: boolean } {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return { value, changed: false };
  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = { ...source };
  let changed = false;

  for (const key of ['title', 'description', 'theory'] as const) {
    if (typeof source[key] !== 'string') continue;
    result[key] = convertField(source[key], summary, table, `${prefix}.${key}`);
    if (result[key] !== source[key]) changed = true;
  }

  const exercise = convertExercise(source.exercise, summary, table, `${prefix}.exercise`);
  if (exercise.changed) {
    result.exercise = exercise.value;
    changed = true;
  }
  const quiz = convertQuiz(source.quiz, summary, table, `${prefix}.quiz`);
  if (quiz.changed) {
    result.quiz = quiz.value;
    changed = true;
  }

  if (
    includeTranslations &&
    typeof source.translations === 'object' &&
    source.translations !== null &&
    !Array.isArray(source.translations)
  ) {
    const translations = source.translations as Record<string, unknown>;
    const uz = convertLesson(translations.uz, summary, table, `${prefix}.translations.uz`, false);
    if (uz.changed) {
      result.translations = { ...translations, uz: uz.value };
      changed = true;
    }
  }

  return { value: changed ? result : value, changed };
}

function convertRow(
  table: TableName,
  row: DatabaseRow,
  summary: ConversionSummary
): { patch: Record<string, unknown>; fields: number } {
  const startingFields = summary.fields;
  const patch: Record<string, unknown> = {};

  if (table === 'course_categories') {
    for (const key of ['name', 'description'] as const) {
      if (typeof row[key] === 'string') {
        const converted = convertField(row[key], summary, table, key);
        if (converted !== row[key]) patch[key] = converted;
      }
    }
    const translations = row.translations;
    if (typeof translations === 'object' && translations !== null && !Array.isArray(translations)) {
      const source = translations as Record<string, unknown>;
      const uz = convertUzbekTranslation(source.uz, summary, table, 'translations.uz', [
        'name',
        'title',
        'description',
      ]);
      if (uz) patch.translations = { ...source, uz };
    }
  } else {
    for (const key of ['title', 'description'] as const) {
      if (typeof row[key] === 'string') {
        const converted = convertField(row[key], summary, table, key);
        if (converted !== row[key]) patch[key] = converted;
      }
    }
    if (Array.isArray(row.levels)) {
      let levelsChanged = false;
      const levels = row.levels.map((level, index) => {
        const converted = convertLesson(level, summary, table, `levels[${index}]`);
        if (converted.changed) levelsChanged = true;
        return converted.value;
      });
      if (levelsChanged) patch.levels = levels;
    }
    const translations = row.translations;
    if (typeof translations === 'object' && translations !== null && !Array.isArray(translations)) {
      const source = translations as Record<string, unknown>;
      const uz = convertUzbekTranslation(source.uz, summary, table, 'translations.uz', [
        'title',
        'description',
      ]);
      if (uz) patch.translations = { ...source, uz };
    }
  }

  return { patch, fields: summary.fields - startingFields };
}

async function loadRows(table: TableName): Promise<DatabaseRow[]> {
  const supabase = getServiceRoleClient();
  const rows: DatabaseRow[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data || []) as DatabaseRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

export async function POST(request: Request) {
  const auth = await requireAdministrator(request).catch((error) => {
    console.error('Failed to authorize Uzbek alphabet conversion.', error);
    return null;
  });
  if (!auth) {
    return NextResponse.json({ error: 'Could not verify administrator access.' }, { status: 500 });
  }
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }
  if (
    typeof body !== 'object' ||
    body === null ||
    !('mode' in body) ||
    (body.mode !== 'preview' && body.mode !== 'apply')
  ) {
    return NextResponse.json({ error: 'Mode must be "preview" or "apply".' }, { status: 400 });
  }
  const mode = body.mode;

  try {
    const tables: TableName[] = ['course_categories', 'courses'];
    const rowsByTable = await Promise.all(
      tables.map(async (table) => [table, await loadRows(table)] as const)
    );
    const summary: ConversionSummary = { records: 0, fields: 0, samples: [] };
    const updates: Array<{
      table: TableName;
      id: string;
      patch: Record<string, unknown>;
      fields: number;
    }> = [];

    for (const [table, rows] of rowsByTable) {
      for (const row of rows) {
        const { patch, fields } = convertRow(table, row, summary);
        if (fields === 0) continue;
        summary.records += 1;
        updates.push({ table, id: row.id, patch, fields });
      }
    }

    if (mode === 'preview') {
      return NextResponse.json(
        { mode: 'preview', ...summary },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    let updatedRows = 0;
    let updatedFields = 0;
    const supabase = getServiceRoleClient();
    for (const update of updates) {
      const { data, error } = await supabase
        .from(update.table)
        .update(update.patch)
        .eq('id', update.id)
        .select('id')
        .maybeSingle();
      if (error) {
        console.error(`Failed to update Uzbek alphabet content in ${update.table}.`, error);
        return NextResponse.json(
          {
            error: 'Conversion stopped after a database update error.',
            updatedRows,
            updatedFields,
          },
          { status: 500 }
        );
      }
      if (!data) {
        console.error(`No ${update.table} row was returned after updating ${update.id}.`);
        return NextResponse.json(
          {
            error: 'Conversion stopped because a record changed or disappeared during the update.',
            updatedRows,
            updatedFields,
          },
          { status: 409 }
        );
      }
      updatedRows += 1;
      updatedFields += update.fields;
    }

    return NextResponse.json(
      { mode: 'apply', updatedRows, updatedFields },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to scan or convert Uzbek alphabet content.', error);
    return NextResponse.json(
      { error: 'Could not scan or update the Uzbek content.' },
      { status: 500 }
    );
  }
}
