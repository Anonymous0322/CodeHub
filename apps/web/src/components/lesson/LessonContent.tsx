import { useI18n } from '@/components/ui/providers';
import { normalizeEscapedText } from '@/lib/utils';

const HEADING_TRANSLATIONS: Record<string, { uz: string; ru: string; en: string }> = {
  'learning objectives': { uz: 'Öquv maqsadlari', ru: 'Цели обучения', en: 'Learning Objectives' },
  'theory': { uz: 'Nazariya', ru: 'Теория', en: 'Theory' },
  'important concepts': { uz: 'Muhim tuşunçalar', ru: 'Важные понятия', en: 'Important Concepts' },
  'code examples': { uz: 'Kod misollari', ru: 'Примеры кода', en: 'Code Examples' },
  'practical exercises': { uz: 'Amaliy maşqlar', ru: 'Практические задания', en: 'Practical Exercises' },
  'expected output': { uz: 'Kutilgan natija', ru: 'Ожидаемый вывод', en: 'Expected Output' },
  'common mistakes': { uz: 'Köp uçraydigan xatolar', ru: 'Частые ошибки', en: 'Common Mistakes' },
  'summary': { uz: 'Xulosa', ru: 'Итог', en: 'Summary' },
  'additional learning tasks': { uz: 'Qöşimça vazifalar', ru: 'Дополнительные задания', en: 'Additional Learning Tasks' },
};

function localizeHeading(text: string, language: 'uz' | 'ru' | 'en'): string {
  const key = text.trim().toLowerCase();
  const match = HEADING_TRANSLATIONS[key];
  return match ? match[language] : text;
}

function renderInline(text: string, keyPrefix: string, formatText: (value: string) => string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={`${keyPrefix}-${index}`} className="font-semibold text-white">{formatText(part.slice(2, -2))}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={`${keyPrefix}-${index}`} className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-neon-cyan">{part.slice(1, -1)}</code>;
    return formatText(part);
  });
}

export function LessonContent({ content }: { content: string }) {
  const { formatText, language, tr } = useI18n();
  const normalizedContent = normalizeEscapedText(content);
  const lines = normalizedContent.split('\n');
  const blocks = [];
  let codeLines: string[] | null = null;

  for (const [index, line] of lines.entries()) {
    if (line.trim().startsWith('```')) {
      if (codeLines) {
        blocks.push(<pre key={`code-${index}`} className="overflow-x-auto rounded-xl bg-[#060914] p-4 font-mono text-sm leading-6 text-emerald-200"><code>{codeLines.join('\n')}</code></pre>);
        codeLines = null;
      } else {
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const Tag = heading[1].length === 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4';
      const localized = localizeHeading(heading[2], language);
      blocks.push(<Tag key={`heading-${index}`} className="pt-2 font-semibold text-white">{renderInline(localized, `heading-${index}`, formatText)}</Tag>);
    } else if (line.startsWith('> ')) {
      const quoteBody = line.slice(2).replace(/^(?:Hint|Maslahat|Подсказка):\s*/i, `${tr('Maslahat', 'Подсказка', 'Hint')}: `);
      blocks.push(<blockquote key={`quote-${index}`} className="border-l-2 border-neon-cyan/40 pl-3 text-slate-300 italic">{renderInline(quoteBody, `quote-${index}`, formatText)}</blockquote>);
    } else if (line.startsWith('- ')) {
      blocks.push(<p key={`list-${index}`} className="pl-4 before:mr-2 before:text-neon-cyan before:content-['•']">{renderInline(line.slice(2), `list-${index}`, formatText)}</p>);
    } else {
      blocks.push(<p key={`line-${index}`} className="min-h-5">{renderInline(line, `line-${index}`, formatText)}</p>);
    }
  }

  if (codeLines) blocks.push(<pre key="code-unclosed" className="overflow-x-auto rounded-xl bg-[#060914] p-4 font-mono text-sm leading-6 text-emerald-200"><code>{codeLines.join('\n')}</code></pre>);
  return <div className="space-y-2 text-sm leading-7 text-slate-300">{blocks}</div>;
}
