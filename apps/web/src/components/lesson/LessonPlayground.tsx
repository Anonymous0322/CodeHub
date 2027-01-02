'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/components/ui/providers';
import { ExerciseCheck, LessonExercise } from '@/store/courseStore';

type PlaygroundLanguage = 'html' | 'css' | 'javascript' | 'python';

interface CompletionItem {
  label: string;
  insertText?: string;
  detail: string;
}

interface LessonPlaygroundProps {
  editorLanguage?: PlaygroundLanguage;
  starterCode?: string;
  exercise?: LessonExercise;
  onExerciseResult?: (result: { passedCount: number; total: number; completed: boolean }) => void;
}

const starters: Record<PlaygroundLanguage, string> = {
  html: '<h1>Salom, dunyo!</h1>\n<p>Bu mening birinchi HTML sahifam.</p>',
  css: 'h1 {\n  color: #06b6d4;\n}\n\np {\n  font-size: 18px;\n}',
  javascript: 'const message = "Salom, JavaScript!";\nconsole.log(message);\ndocument.querySelector("#output").textContent = message;',
  python: 'name = "Developer"\nprint(f"Salom, {name}!")',
};

const FILE_NAMES: Record<PlaygroundLanguage, string> = {
  html: 'index.html',
  css: 'styles.css',
  javascript: 'script.js',
  python: 'main.py',
};

const CHECK_LABEL_TRANSLATIONS: Record<string, string> = {
  'Has output element': 'Chiqish elementi mavjud bo‘lsin',
  'CSS style check': 'CSS uslubi to‘g‘ri qo‘llangan bo‘lsin',
  'Output text check': 'Chiqish elementi kutilgan matnni o‘z ichiga olsin',
  'Element exists check': 'Kerakli HTML element mavjud bo‘lsin',
};

function getLocalizedCheckLabel(check: ExerciseCheck, formatText: (text: string) => string): string {
  if (check.label === 'Has required HTML element') {
    return check.selector
      ? `Sahifada <${check.selector}> elementi mavjud bo‘lsin`
      : 'Kerakli HTML element mavjud bo‘lsin';
  }
  if (check.label === 'Element contains expected text') {
    return check.selector && check.expected
      ? `<${check.selector}> elementi ichida "${check.expected}" matni bo‘lsin`
      : 'Element kutilgan matnni o‘z ichiga olsin';
  }
  return CHECK_LABEL_TRANSLATIONS[check.label] || formatText(check.label);
}

const COMPLETIONS: Record<PlaygroundLanguage, CompletionItem[]> = {
  html: [
    { label: 'html', insertText: '<!DOCTYPE html>\n<html lang="uz">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Sahifa</title>\n</head>\n<body>\n  \n</body>\n</html>', detail: 'HTML5 shablon' },
    { label: 'head', insertText: '<head>\n  \n</head>', detail: 'Hujjat boshi' },
    { label: 'body', insertText: '<body>\n  \n</body>', detail: 'Sahifa tanasi' },
    { label: 'header', insertText: '<header></header>', detail: 'Sarlavha qismi' },
    { label: 'nav', insertText: '<nav></nav>', detail: 'Navigatsiya' },
    { label: 'main', insertText: '<main></main>', detail: 'Asosiy kontent' },
    { label: 'footer', insertText: '<footer></footer>', detail: 'Pastki qism' },
    { label: 'section', insertText: '<section></section>', detail: 'Bo‘lim' },
    { label: 'div', insertText: '<div></div>', detail: 'Blok konteyner' },
    { label: 'span', insertText: '<span></span>', detail: 'Inline konteyner' },
    { label: 'h1', insertText: '<h1></h1>', detail: 'Asosiy sarlavha' },
    { label: 'h2', insertText: '<h2></h2>', detail: 'Sarlavha 2' },
    { label: 'h3', insertText: '<h3></h3>', detail: 'Sarlavha 3' },
    { label: 'p', insertText: '<p></p>', detail: 'Paragraf' },
    { label: 'a', insertText: '<a href="#"></a>', detail: 'Havola' },
    { label: 'img', insertText: '<img src="" alt="" />', detail: 'Rasm' },
    { label: 'button', insertText: '<button></button>', detail: 'Tugma' },
    { label: 'input', insertText: '<input type="text" placeholder="" />', detail: 'Kiritish maydoni' },
    { label: 'ul', insertText: '<ul>\n  <li></li>\n</ul>', detail: 'Ro‘yxat' },
    { label: 'li', insertText: '<li></li>', detail: 'Ro‘yxat elementi' },
    { label: 'class', insertText: 'class=""', detail: 'CSS sinf' },
    { label: 'id', insertText: 'id=""', detail: 'Unikal ID' },
  ],
  css: [
    { label: 'color', insertText: 'color: ;', detail: 'Matn rangi' },
    { label: 'background', insertText: 'background: ;', detail: 'Fon' },
    { label: 'background-color', insertText: 'background-color: ;', detail: 'Fon rangi' },
    { label: 'font-size', insertText: 'font-size: 16px;', detail: 'Shrift o‘lchami' },
    { label: 'font-weight', insertText: 'font-weight: 600;', detail: 'Shrift qalinligi' },
    { label: 'font-family', insertText: 'font-family: sans-serif;', detail: 'Shrift turi' },
    { label: 'display', insertText: 'display: flex;', detail: 'Ko‘rsatish turi' },
    { label: 'flex-direction', insertText: 'flex-direction: row;', detail: 'Flex yo‘nalishi' },
    { label: 'justify-content', insertText: 'justify-content: center;', detail: 'Gorizontal joylashuv' },
    { label: 'align-items', insertText: 'align-items: center;', detail: 'Vertikal joylashuv' },
    { label: 'gap', insertText: 'gap: 12px;', detail: 'Oraliq' },
    { label: 'padding', insertText: 'padding: 16px;', detail: 'Ichki bo‘shliq' },
    { label: 'margin', insertText: 'margin: 0 auto;', detail: 'Tashqi bo‘shliq' },
    { label: 'border', insertText: 'border: 1px solid #cbd5e1;', detail: 'Chegara' },
    { label: 'border-radius', insertText: 'border-radius: 8px;', detail: 'Burchak yumaloqligi' },
    { label: 'width', insertText: 'width: 100%;', detail: 'Kenglik' },
    { label: 'height', insertText: 'height: auto;', detail: 'Balandlik' },
    { label: 'text-align', insertText: 'text-align: center;', detail: 'Matn tekislash' },
    { label: 'box-shadow', insertText: 'box-shadow: 0 4px 12px rgba(0,0,0,0.1);', detail: 'Soya' },
  ],
  javascript: [
    { label: 'console.log', insertText: 'console.log()', detail: 'Konsolga chiqarish' },
    { label: 'const', insertText: 'const ', detail: 'O‘zgarmas o‘zgaruvchi' },
    { label: 'let', insertText: 'let ', detail: 'O‘zgaruvchi' },
    { label: 'function', insertText: 'function name() {\n  \n}', detail: 'Funksiya' },
    { label: 'return', insertText: 'return ', detail: 'Qiymat qaytarish' },
    { label: 'if', insertText: 'if (condition) {\n  \n}', detail: 'Shart operatori' },
    { label: 'for', insertText: 'for (let i = 0; i < 10; i++) {\n  \n}', detail: 'Takrorlanish' },
    { label: 'map', insertText: '.map(item => item)', detail: 'Massivni aylantirish' },
    { label: 'filter', insertText: '.filter(item => true)', detail: 'Massivni filtrlash' },
    { label: 'reduce', insertText: '.reduce((acc, cur) => acc + cur, 0)', detail: 'Yig‘ish' },
    { label: 'forEach', insertText: '.forEach(item => {\n  \n})', detail: 'Har bir element' },
    { label: 'document.querySelector', insertText: 'document.querySelector("#output")', detail: 'Elementni tanlash' },
    { label: 'addEventListener', insertText: 'addEventListener("click", () => {\n  \n})', detail: 'Hodisa tinglash' },
    { label: 'textContent', insertText: 'textContent = ', detail: 'Matnni o‘zgartirish' },
  ],
  python: [
    { label: 'print', insertText: 'print()', detail: 'Ekranga chiqarish' },
    { label: 'def', insertText: 'def func_name():\n  ', detail: 'Funksiya yaratish' },
    { label: 'for', insertText: 'for item in items:\n  ', detail: 'Sikl' },
    { label: 'if', insertText: 'if condition:\n  ', detail: 'Shart' },
    { label: 'elif', insertText: 'elif condition:\n  ', detail: 'Qo‘shimcha shart' },
    { label: 'else', insertText: 'else:\n  ', detail: 'Aks holda' },
    { label: 'return', insertText: 'return ', detail: 'Qiymat qaytarish' },
    { label: 'len', insertText: 'len()', detail: 'Uzunlik' },
    { label: 'range', insertText: 'range(10)', detail: 'Sonlar oralig‘i' },
    { label: 'input', insertText: 'input("Savol: ")', detail: 'Foydalanuvchi kiritishi' },
  ],
};

const labels = {
  en: {
    title: 'Mini VS Code Playground',
    run: 'Run code',
    check: 'Check exercise',
    reset: 'Reset',
    copy: 'Copy',
    copied: 'Copied',
    language: 'Language',
    html: 'HTML',
    css: 'CSS',
    javascript: 'JavaScript',
    python: 'Python',
    editor: 'Code editor',
    preview: 'Live preview',
    consoleTitle: 'Console output',
    empty: 'Click "Run code" or "Check exercise" to see the live result.',
    suggestions: 'Suggestions',
    accept: 'Tab / Enter to insert · Esc to hide',
    exercise: 'Coding exercise',
    passed: 'Passed',
    failed: 'Failed',
    allPassed: 'Correct! All exercise checks passed. You can now mark the lesson complete.',
    someFailed: 'Not quite right yet. Fix the failed checks below and try again.',
    runtimeError: 'Error in your code:',
    emptyCode: 'Please write some code before checking the exercise.',
    unchangedCode: 'Write your own solution first — the starter code has not been changed yet.',
    noChecksPassed: 'Correct! Your code ran without errors. You can now mark the lesson complete.',
  },
  ru: {
    title: 'Мини VS Code редактор',
    run: 'Запустить код',
    check: 'Проверить задание',
    reset: 'Сброс',
    copy: 'Копировать',
    copied: 'Скопировано',
    language: 'Язык',
    html: 'HTML',
    css: 'CSS',
    javascript: 'JavaScript',
    python: 'Python',
    editor: 'Редактор кода',
    preview: 'Результат',
    consoleTitle: 'Вывод консоли',
    empty: 'Нажмите «Запустить код» или «Проверить задание», чтобы увидеть результат.',
    suggestions: 'Подсказки',
    accept: 'Tab / Enter — вставить · Esc — скрыть',
    exercise: 'Практическое задание',
    passed: 'Выполнено',
    failed: 'Ошибка',
    allPassed: 'Правильно! Все проверки пройдены. Теперь можно завершить урок.',
    someFailed: 'Есть ошибки. Исправьте пункты ниже и попробуйте снова.',
    runtimeError: 'Ошибка в коде:',
    emptyCode: 'Сначала напишите код перед проверкой задания.',
    unchangedCode: 'Сначала напишите решение — начальный код не был изменён.',
    noChecksPassed: 'Правильно! Код выполнился без ошибок. Теперь можно завершить урок.',
  },
  uz: {
    title: 'Mini VS Code muharriri',
    run: 'Kodni işga tuşiriş',
    check: 'Bajardim — tekşiriş',
    reset: 'Tiklaş',
    copy: 'Nusxalaş',
    copied: 'Nusxalandi',
    language: 'Til',
    html: 'HTML',
    css: 'CSS',
    javascript: 'JavaScript',
    python: 'Python',
    editor: 'Kod muharriri',
    preview: 'Jonli natija',
    consoleTitle: 'Konsol natijasi',
    empty: 'Natijani köriş uçun "Kodni işga tuşiriş" yoki "Bajardim — tekşiriş" tugmasini bosing.',
    suggestions: 'Kod takliflari',
    accept: 'Tab / Enter — qöyiş · Esc — yopiş',
    exercise: 'Amaliy vazifa',
    passed: 'Töğri',
    failed: 'Xato',
    allPassed: 'Töğri! Barça tekşiruvlardan muvaffaqiyatli ötdingiz. Endi darsni yakunlashingiz mumkin.',
    someFailed: 'Xato! Quyidagi qizil bandlarni töğrilab, qayta tekşiring.',
    runtimeError: 'Kodingizda xatolik:',
    emptyCode: 'Tekşirişdan oldin avval kod yozing.',
    unchangedCode: 'Avval öz yechimingizni yozing — boşlanğiç kod hali özgartirilmagan.',
    noChecksPassed: 'Töğri! Kodingiz xatosiz işladi. Endi darsni yakunlashingiz mumkin.',
  },
} as const;

const CONSOLE_BRIDGE = `<script>(()=>{const logs=[];const origLog=console.log;console.log=(...args)=>{const text=args.map(a=>typeof a==='object'?JSON.stringify(a):String(a)).join(' ');logs.push(text);parent.postMessage({type:'codehub-console',logs:[...logs]},'*');origLog.apply(console,args)};window.onerror=(msg)=>{parent.postMessage({type:'codehub-runtime-error',message:String(msg)},'*');return false}})()</script>`;

function buildDocument(language: PlaygroundLanguage, code: string, exercise?: LessonExercise) {
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'">`;
  const baseStyle = `<style>body{font-family:system-ui,-apple-system,sans-serif;padding:16px;color:#0f172a;background:#fff}#output{white-space:pre-wrap}</style>`;

  let page: string;
  if (language === 'css') {
    const safeCss = code.replace(/<\/style/gi, '<\\/style');
    page = `<!doctype html><html><head><meta charset="utf-8">${policy}${baseStyle}${CONSOLE_BRIDGE}<style>${safeCss}</style></head><body><h1>Salom, dunyo!</h1><p>CSS natijasini shu yerda ko‘ring.</p></body></html>`;
  } else if (language === 'javascript') {
    const safeScript = code.replace(/<\/script/gi, '<\\/script');
    page = `<!doctype html><html><head><meta charset="utf-8">${policy}${baseStyle}${CONSOLE_BRIDGE}</head><body><h1>JavaScript natijasi</h1><p id="output"></p><script>try{${safeScript}}catch(err){parent.postMessage({type:'codehub-runtime-error',message:String(err)},'*')}</script></body></html>`;
  } else if (language === 'python') {
    const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    page = `<!doctype html><html><head><meta charset="utf-8">${policy}${baseStyle}</head><body style="font-family:monospace"><div><strong>Python Preview</strong><p style="font-size:12px;color:#475569">Browser sandbox previews code structure (use print() checks or local Python 3 to execute).</p><pre style="background:#f1f5f9;padding:12px;border-radius:8px;overflow:auto">${escaped}</pre></div></body></html>`;
  } else {
    page = `<!doctype html><html><head><meta charset="utf-8">${policy}${baseStyle}${CONSOLE_BRIDGE}</head><body>${code}</body></html>`;
  }

  if (exercise) {
    const checks = JSON.stringify(
      exercise.checks.map(({ id, selector, type, expected, property }) => ({ id, selector, type, expected, property })),
    ).replace(/</g, '\\u003c');
    const checkScript = `<script>(()=>{const norm=v=>String(v||'').replace(/;+$/,'').trim().toLowerCase();const normColor=val=>{const probe=document.createElement('span');probe.style.color='';probe.style.color=val;if(!probe.style.color)return null;probe.style.display='none';document.body.appendChild(probe);const computed=getComputedStyle(probe).color.trim().toLowerCase();probe.remove();return computed};const checks=${checks};const results=checks.map(check=>{try{const element=document.querySelector(check.selector);if(check.type==='element')return{id:check.id,passed:Boolean(element)};if(!element)return{id:check.id,passed:false};const expected=norm(check.expected);if(check.type==='text')return{id:check.id,passed:norm(element.textContent).includes(expected)};const prop=norm(check.property);const actual=norm(getComputedStyle(element).getPropertyValue(prop));if(actual===expected)return{id:check.id,passed:true};if(prop.includes('color')||prop==='background'){const c1=normColor(actual);const c2=normColor(expected);if(c1&&c2&&c1===c2)return{id:check.id,passed:true}}return{id:check.id,passed:false}}catch{return{id:check.id,passed:false}}});parent.postMessage({type:'codelearn-exercise-result',results},'*')})()</script>`;
    page = /<\/body>/i.test(page) ? page.replace(/<\/body>/i, `${checkScript}</body>`) : `${page}${checkScript}`;
  }

  return page;
}

export function LessonPlayground({ editorLanguage = 'html', starterCode, exercise, onExerciseResult }: LessonPlaygroundProps) {
  const { language, formatText } = useI18n();
  const [selectedLanguage, setSelectedLanguage] = useState<PlaygroundLanguage>(editorLanguage);
  const [codes, setCodes] = useState<Record<PlaygroundLanguage, string>>({
    ...starters,
    [editorLanguage]: starterCode || starters[editorLanguage],
  });
  const [preview, setPreview] = useState('');
  const [previewKey, setPreviewKey] = useState(0);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [checkResults, setCheckResults] = useState<Record<string, boolean> | null>(null);
  const [checkBanner, setCheckBanner] = useState<{ status: 'pass' | 'fail'; message: string } | null>(null);
  const [completion, setCompletion] = useState<{ start: number; end: number; query: string } | null>(null);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(0);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [copied, setCopied] = useState(false);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const pendingCheckRef = useRef(false);

  const rawText = labels[language as keyof typeof labels] || labels.en;
  const text = language === 'uz'
    ? (Object.fromEntries(Object.entries(rawText).map(([k, v]) => [k, formatText(v)])) as typeof labels.uz)
    : rawText;

  const code = codes[selectedLanguage];
  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);

  const matches = useMemo(() => {
    if (!completion) return [];
    const q = completion.query.toLowerCase();
    return COMPLETIONS[selectedLanguage].filter(item => item.label.toLowerCase().startsWith(q)).slice(0, 6);
  }, [completion, selectedLanguage]);

  useEffect(() => {
    setSelectedLanguage(editorLanguage);
    setCodes({ ...starters, [editorLanguage]: starterCode || starters[editorLanguage] });
    setPreview('');
    setConsoleLogs([]);
    setRuntimeError(null);
    setCheckResults(null);
    setCheckBanner(null);
    setCompletion(null);
  }, [editorLanguage, starterCode]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow || !event.data) return;

      if (event.data.type === 'codehub-console' && Array.isArray(event.data.logs)) {
        setConsoleLogs(event.data.logs.map(String));
        return;
      }

      if (event.data.type === 'codehub-runtime-error' && typeof event.data.message === 'string') {
        const errMsg = event.data.message;
        setRuntimeError(errMsg);
        if (pendingCheckRef.current) {
          pendingCheckRef.current = false;
          setCheckBanner({ status: 'fail', message: `${text.runtimeError} ${errMsg}` });
          onExerciseResult?.({ passedCount: 0, total: Math.max(1, exercise?.checks.length || 1), completed: false });
        }
        return;
      }

      if (event.data.type === 'codelearn-exercise-result' && exercise && Array.isArray(event.data.results)) {
        pendingCheckRef.current = false;
        if (exercise.checks.length === 0) {
          return;
        }
        const results: { id: string; passed: boolean }[] = [];
        for (const result of event.data.results) {
          if (!result || typeof result !== 'object' || typeof result.id !== 'string' || typeof result.passed !== 'boolean') return;
          results.push({ id: result.id, passed: result.passed });
        }
        const passedCount = results.filter(r => r.passed).length;
        const allPassed = passedCount === results.length;
        setCheckResults(Object.fromEntries(results.map(r => [r.id, r.passed])));
        setCheckBanner({
          status: allPassed ? 'pass' : 'fail',
          message: allPassed ? text.allPassed : `${text.someFailed} (${passedCount}/${results.length})`,
        });
        onExerciseResult?.({ passedCount, total: results.length, completed: allPassed });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [exercise, onExerciseResult, text]);

  const updateCursorMeta = (value: string, cursor: number) => {
    const before = value.slice(0, cursor);
    const lines = before.split('\n');
    setCursorPos({ line: lines.length, col: (lines[lines.length - 1]?.length || 0) + 1 });
  };

  const updateCode = (value: string, cursor: number) => {
    setCodes(current => ({ ...current, [selectedLanguage]: value }));
    updateCursorMeta(value, cursor);
    const beforeCursor = value.slice(0, cursor);
    const token = beforeCursor.match(/[a-zA-Z.][a-zA-Z0-9-]*$/);
    if (token && token[0].length >= 2) {
      setCompletion({ start: cursor - token[0].length, end: cursor, query: token[0] });
      setActiveSuggestionIdx(0);
    } else {
      setCompletion(null);
    }
  };

  const acceptCompletion = (item: CompletionItem) => {
    if (!completion) return;
    const isHtmlTagOpen = selectedLanguage === 'html' && code.slice(0, completion.start).endsWith('<');
    const insertText = isHtmlTagOpen ? item.label : (item.insertText ?? item.label);
    const nextCode = `${code.slice(0, completion.start)}${insertText}${code.slice(completion.end)}`;
    const cursor = completion.start + insertText.length;
    setCodes(current => ({ ...current, [selectedLanguage]: nextCode }));
    setCompletion(null);
    updateCursorMeta(nextCode, cursor);
    requestAnimationFrame(() => {
      editorRef.current?.focus();
      editorRef.current?.setSelectionRange(cursor, cursor);
    });
  };

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const target = event.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;

    if (matches.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveSuggestionIdx(idx => (idx + 1) % matches.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveSuggestionIdx(idx => (idx - 1 + matches.length) % matches.length);
        return;
      }
      if (event.key === 'Tab' || event.key === 'Enter') {
        event.preventDefault();
        acceptCompletion(matches[activeSuggestionIdx] || matches[0]);
        return;
      }
      if (event.key === 'Escape') {
        setCompletion(null);
        return;
      }
    }

    // Tab inserts 2 spaces (VS Code style)
    if (event.key === 'Tab') {
      event.preventDefault();
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      setCodes(curr => ({ ...curr, [selectedLanguage]: next }));
      requestAnimationFrame(() => target.setSelectionRange(start + 2, start + 2));
      return;
    }

    // Auto-indent on Enter
    if (event.key === 'Enter') {
      event.preventDefault();
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const indent = currentLine.match(/^\s*/)?.[0] || '';
      const extra = currentLine.trimEnd().endsWith('{') ? '  ' : '';
      const insertion = `\n${indent}${extra}`;
      const next = `${code.slice(0, start)}${insertion}${code.slice(end)}`;
      setCodes(curr => ({ ...curr, [selectedLanguage]: next }));
      requestAnimationFrame(() => {
        const pos = start + insertion.length;
        target.setSelectionRange(pos, pos);
        updateCursorMeta(next, pos);
      });
      return;
    }

    // Auto-close pairs
    const pairs: Record<string, string> = { '{': '}', '(': ')', '[': ']', '"': '"', "'": "'" };
    if (pairs[event.key] && start === end) {
      event.preventDefault();
      const close = pairs[event.key];
      const next = `${code.slice(0, start)}${event.key}${close}${code.slice(end)}`;
      setCodes(curr => ({ ...curr, [selectedLanguage]: next }));
      requestAnimationFrame(() => target.setSelectionRange(start + 1, start + 1));
    }
  };

  const handleRun = () => {
    setConsoleLogs([]);
    setRuntimeError(null);
    setCheckBanner(null);
    pendingCheckRef.current = false;
    setPreview(buildDocument(selectedLanguage, code));
    setPreviewKey(k => k + 1);
  };

  const handleCheckExercise = () => {
    const trimmed = code.trim();
    const initial = (starterCode && selectedLanguage === editorLanguage ? starterCode : starters[selectedLanguage]).trim();

    if (!trimmed) {
      setCheckBanner({ status: 'fail', message: text.emptyCode });
      onExerciseResult?.({ passedCount: 0, total: Math.max(1, exercise?.checks.length || 1), completed: false });
      return;
    }

    if (exercise && (!exercise.checks || exercise.checks.length === 0) && trimmed === initial) {
      setCheckBanner({ status: 'fail', message: text.unchangedCode });
      onExerciseResult?.({ passedCount: 0, total: 1, completed: false });
      return;
    }

    setConsoleLogs([]);
    setRuntimeError(null);
    setCheckResults(null);
    setCheckBanner(null);

    if (selectedLanguage === 'javascript') {
      try {
        // Quick syntax verification before running inside sandbox
        new Function(code);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setRuntimeError(msg);
        setCheckBanner({ status: 'fail', message: `${text.runtimeError} ${msg}` });
        onExerciseResult?.({ passedCount: 0, total: Math.max(1, exercise?.checks.length || 1), completed: false });
        return;
      }
    }

    pendingCheckRef.current = true;
    setPreview(buildDocument(selectedLanguage, code, exercise));
    setPreviewKey(k => k + 1);

    // For lessons whose exercise has no automated DOM checks, pass automatically if no runtime error occurs.
    if (!exercise || exercise.checks.length === 0) {
      window.setTimeout(() => {
        if (pendingCheckRef.current) {
          pendingCheckRef.current = false;
          setCheckBanner({ status: 'pass', message: text.noChecksPassed });
          onExerciseResult?.({ passedCount: 1, total: 1, completed: true });
        }
      }, 250);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleReset = () => {
    setCodes(curr => ({ ...curr, [selectedLanguage]: starterCode && selectedLanguage === editorLanguage ? starterCode : starters[selectedLanguage] }));
    setCheckResults(null);
    setCheckBanner(null);
    setRuntimeError(null);
    setConsoleLogs([]);
  };

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#09090b] dark:shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
      {/* VS Code Title / Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5 backdrop-blur-md dark:border-white/[0.08] dark:bg-zinc-900/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#ff5f56]" />
            <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
            <span className="h-3 w-3 rounded-full bg-[#27c93f]" />
          </div>
          <div className="flex items-center gap-1.5 rounded-t-md border border-slate-300 border-b-0 bg-white px-3 py-1 font-mono text-xs text-slate-700 dark:border-white/10 dark:bg-[#09090b] dark:text-slate-200">
            <span className="text-indigo-700 dark:text-indigo-300">●</span>
            <span>{FILE_NAMES[selectedLanguage]}</span>
          </div>
          <span className="hidden sm:inline text-[11px] text-slate-600 dark:text-slate-400">{text.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            id="lesson-playground-language"
            aria-label={text.language}
            value={selectedLanguage}
            onChange={event => {
              setSelectedLanguage(event.target.value as PlaygroundLanguage);
              setPreview('');
              setConsoleLogs([]);
              setRuntimeError(null);
              setCheckResults(null);
              setCompletion(null);
              setCheckBanner(null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none dark:border-white/10 dark:bg-[#09090b] dark:text-slate-200"
          >
            <option value="html">{text.html}</option>
            <option value="css">{text.css}</option>
            <option value="javascript">{text.javascript}</option>
            <option value="python">Python</option>
          </select>
          <button type="button" onClick={() => void handleCopy()} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10">
            {copied ? text.copied : text.copy}
          </button>
          <button type="button" onClick={handleReset} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10">
            {text.reset}
          </button>
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid lg:grid-cols-2">
        {/* Left: Code Editor */}
        <div className="flex flex-col border-b border-slate-200 lg:border-b-0 lg:border-r dark:border-white/10">
          <div className="relative flex min-h-[280px] max-h-[420px] flex-1 overflow-hidden bg-slate-50 dark:bg-[#09090b]">
            {/* Synchronized Line Numbers Gutter */}
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="select-none overflow-hidden border-r border-slate-200 bg-slate-100 px-3 py-4 text-right font-mono text-xs leading-6 text-slate-500 dark:border-white/[0.06] dark:bg-[#09090b] dark:text-zinc-500"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            {/* Editor Textarea */}
            <textarea
              ref={editorRef}
              id="lesson-playground-code"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={code}
              onScroll={e => {
                if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
              }}
              onChange={e => updateCode(e.target.value, e.target.selectionStart)}
              onKeyDown={handleEditorKeyDown}
              onClick={e => {
                updateCursorMeta(e.currentTarget.value, e.currentTarget.selectionStart);
              }}
              className="min-h-[280px] w-full flex-1 resize-none overflow-auto bg-transparent p-4 font-mono text-[13px] leading-6 text-slate-900 outline-none caret-indigo-600 dark:text-zinc-100 dark:caret-indigo-400"
              aria-label={text.editor}
            />
          </div>

          {/* Non-blocking Docked Suggestions Bar (NEVER covers code!) */}
          {matches.length > 0 && (
            <div className="border-t border-slate-200 bg-slate-100 px-3 py-2 dark:border-white/[0.08] dark:bg-zinc-900/80" role="listbox" aria-label={text.suggestions}>
              <div className="flex flex-wrap items-center gap-1.5">
                {matches.map((item, idx) => (
                  <button
                    key={item.label}
                    type="button"
                    role="option"
                    aria-selected={idx === activeSuggestionIdx}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => acceptCompletion(item)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                      idx === activeSuggestionIdx
                        ? 'border-indigo-300 bg-indigo-100 text-indigo-900 dark:border-indigo-400/40 dark:bg-indigo-400/[0.12] dark:text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-white/10 dark:bg-[#09090b] dark:text-slate-300 dark:hover:border-white/25'
                    }`}
                  >
                    <span className="text-indigo-300">{item.label}</span>
                    <span className="hidden sm:inline text-[10px] text-slate-600 font-sans dark:text-slate-400">{item.detail}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-400">{text.accept}</p>
            </div>
          )}

          {/* VS Code Status Bar */}
          <div className="flex items-center justify-between border-t border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-[10px] text-indigo-900 dark:border-white/[0.08] dark:bg-indigo-500/15 dark:text-indigo-100">
            <span>{selectedLanguage.toUpperCase()} · UTF-8</span>
            <span>Ln {cursorPos.line}, Col {cursorPos.col} · {lineCount} lines</span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 border-t border-slate-200 bg-slate-100 p-3 dark:border-white/[0.08] dark:bg-zinc-900/80">
            <button
              type="button"
              onClick={handleRun}
              className="rounded-xl border border-indigo-300 bg-indigo-100 px-4 py-2 text-xs font-semibold text-indigo-900 transition-all hover:border-indigo-400 hover:bg-indigo-200 dark:border-indigo-300/30 dark:bg-indigo-500/20 dark:text-indigo-100 dark:shadow-[0_0_18px_rgba(99,102,241,0.2)] dark:hover:border-indigo-200/50 dark:hover:bg-indigo-500/30 dark:hover:shadow-[0_0_24px_rgba(99,102,241,0.3)]"
            >
              ▶ {text.run}
            </button>
            <button
              type="button"
              onClick={handleCheckExercise}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-indigo-400/30 dark:hover:bg-indigo-400/[0.08]"
            >
              ✓ {text.check}
            </button>
          </div>
        </div>

        {/* Right: Live Preview + Console */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 p-4 lg:border-l lg:border-t-0 dark:border-white/[0.08] dark:bg-zinc-900/40">
          <h3 className="text-xs font-medium text-slate-600 dark:text-slate-400">{text.preview}</h3>
          {preview ? (
            <iframe
              key={previewKey}
              ref={iframeRef}
              title={text.preview}
              sandbox="allow-scripts"
              srcDoc={preview}
              className="h-64 w-full rounded-xl border border-white/10 bg-white"
            />
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-xs text-slate-600 dark:border-white/10 dark:bg-[#09090b] dark:text-slate-400">
              {text.empty}
            </div>
          )}

          {(consoleLogs.length > 0 || runtimeError) && (
            <div className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs dark:border-white/10 dark:bg-[#09090b]">
              <p className="text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400">{text.consoleTitle}</p>
              {consoleLogs.map((line, i) => (
                <div key={i} className="text-emerald-800 dark:text-emerald-300">&gt; {line}</div>
              ))}
              {runtimeError && (
                <div className="text-rose-700 dark:text-rose-400">✕ {runtimeError}</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Prominent Pass / Fail Result Banner */}
      {checkBanner && (
        <div
          role="status"
          className={`mx-4 my-3 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            checkBanner.status === 'pass'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200'
          }`}
        >
          <span className="text-base">{checkBanner.status === 'pass' ? '✅' : '❌'}</span>
          <span>{checkBanner.message}</span>
        </div>
      )}

      {/* Exercise Checklist */}
      {exercise && (
        <div className="border-t border-slate-200 bg-slate-100 p-4 dark:border-white/10 dark:bg-[#1a1d26]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{text.exercise}</h3>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-slate-700 dark:text-slate-300">{formatText(exercise.instructions)}</p>
          {exercise.checks.length > 0 && (
            <ul className="mt-3 space-y-2">
              {exercise.checks.map(check => (
                <li key={check.id} className="flex items-start gap-2 text-xs">
                  <span
                    aria-hidden="true"
                    className={checkResults?.[check.id] ? 'text-emerald-700 dark:text-emerald-300' : checkResults ? 'text-rose-700 dark:text-rose-300' : 'text-slate-600 dark:text-slate-400'}
                  >
                    {checkResults?.[check.id] ? '✓' : checkResults ? '✕' : '○'}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {language === 'uz' ? getLocalizedCheckLabel(check, formatText) : formatText(check.label)}
                  </span>
                  {checkResults && (
                    <span className={`ml-auto font-semibold ${checkResults[check.id] ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                      {checkResults[check.id] ? text.passed : text.failed}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
