import { useMemo, useRef } from 'react';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';
import c from 'highlight.js/lib/languages/c';
import python from 'highlight.js/lib/languages/python';
import javascript from 'highlight.js/lib/languages/javascript';
import dart from 'highlight.js/lib/languages/dart';

hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('c', c);
hljs.registerLanguage('python', python);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('dart', dart);

function highlightCodeSafe(code: string, language: string): string {
  const lang = hljs.getLanguage(language) ? language : 'cpp';
  try {
    return hljs.highlight(code, { language: lang }).value;
  } catch {
    return code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

interface CppCodeViewProps {
  code: string;
  language?: string;
  maxLines?: number;
  className?: string;
}

export function CppCodeView({ code, language = 'cpp', maxLines, className = '' }: CppCodeViewProps) {
  const displayCode = useMemo(() => {
    if (!maxLines) return code;
    const lines = code.split('\n');
    if (lines.length <= maxLines) return code;
    return `${lines.slice(0, maxLines).join('\n')}\n// ...`;
  }, [code, maxLines]);

  const highlighted = useMemo(
    () => highlightCodeSafe(displayCode, language),
    [displayCode, language]
  );

  return (
    <pre
      className={`overflow-x-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-[13px] leading-relaxed font-mono ${className}`}
    >
      <code
        className={`hljs language-${language}`}
        dangerouslySetInnerHTML={{ __html: highlighted }}
      />
    </pre>
  );
}

interface CppCodeEditorProps {
  value: string;
  language?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}

/**
 * Live C++ syntax-highlighted editor using a transparent textarea layered
 * directly over a synchronized highlight.js pre/code block.
 */
export function CppCodeEditor({
  value,
  language = 'cpp',
  onChange,
  placeholder = '#include <iostream>\n\nint main() {\n  std::cout << "Hello MyOne\\n";\n  return 0;\n}',
  minHeightClass = 'min-h-[240px]',
}: CppCodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);

  const highlighted = useMemo(
    () => highlightCodeSafe(`${value || placeholder}${value.endsWith('\n') ? ' ' : ''}`, language),
    [value, placeholder, language]
  );

  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (!preRef.current) return;
    preRef.current.scrollTop = e.currentTarget.scrollTop;
    preRef.current.scrollLeft = e.currentTarget.scrollLeft;
  };

  return (
    <div className="code-editor-wrap rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 overflow-hidden">
      <pre
        ref={preRef}
        aria-hidden="true"
        className={`code-editor-layer code-editor-highlight ${minHeightClass} ${
          !value ? 'opacity-45' : ''
        }`}
      >
        <code
          className={`hljs language-${language}`}
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </pre>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={syncScroll}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder=""
        aria-label="Code editor"
        className={`code-editor-layer code-editor-textarea ${minHeightClass}`}
      />
    </div>
  );
}
