"use client";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Vylepšený Markdown renderer — profesionální typografie pro lepší čitelnost.
// Custom komponenty pro nadpisy, tabulky, kódy, citace a seznamy.
export default function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="markdown-body text-slate-800 leading-relaxed text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Nadpisy — čisté, s jasnou hierarchií
          h1: ({ children }) => (
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 mt-0 mb-4">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 mt-8 mb-3 pb-2 border-b-2 border-slate-200">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-base font-bold text-slate-900 mt-4 mb-2">
              {children}
            </h4>
          ),
          // Odstavce — pohodlné řádkování
          p: ({ children }) => (
            <p className="my-3 text-slate-700 leading-7">
              {children}
            </p>
          ),
          // Seznamy — čitelné odrážky
          ul: ({ children }) => (
            <ul className="my-3 space-y-1.5 pl-5 list-disc marker:text-blue-500">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3 space-y-1.5 pl-5 list-decimal marker:font-bold marker:text-blue-600">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-slate-700 leading-6">
              {children}
            </li>
          ),
          // Tučné a kurzíva
          strong: ({ children }) => (
            <strong className="font-bold text-slate-900">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700">{children}</em>
          ),
          // Kód — inline i blok
          code: ({ className, children }) => {
            const isBlock = className?.includes('language-');
            if (isBlock) {
              return (
                <pre className="my-4 p-4 bg-slate-900 text-slate-100 rounded-lg overflow-x-auto text-sm font-mono">
                  <code className={className}>{children}</code>
                </pre>
              );
            }
            return (
              <code className="px-1.5 py-0.5 bg-slate-100 text-blue-700 rounded font-mono text-[13px]">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-4 p-4 bg-slate-900 text-slate-100 rounded-lg overflow-x-auto text-sm font-mono">
              {children}
            </pre>
          ),
          // Tabulky — čisté, s oddělenými řádky
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-50">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-2.5 text-left font-bold text-slate-900 border-b-2 border-slate-200 whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-2.5 border-b border-slate-100 text-slate-700 align-top">
              {children}
            </td>
          ),
          // Citace
          blockquote: ({ children }) => (
            <blockquote className="my-4 pl-4 border-l-4 border-blue-500 bg-blue-50/50 py-2 pr-3 rounded-r-lg text-slate-600 italic">
              {children}
            </blockquote>
          ),
          // Odkazy
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 font-medium hover:text-blue-800 hover:underline"
            >
              {children}
            </a>
          ),
          // Horizontální čára
          hr: () => (
            <hr className="my-6 border-slate-200" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
