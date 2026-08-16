"use client";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Markdown renderer — čistá typografie s design tokeny.
export default function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="text-[var(--text-secondary)] leading-relaxed text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] mt-0 mb-4">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl font-bold tracking-tight text-[var(--text)] mt-8 mb-3 pb-2 border-b border-[var(--border)]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-semibold text-[var(--text)] mt-6 mb-2">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-base font-semibold text-[var(--text)] mt-4 mb-2">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="my-3 text-[var(--text-secondary)] leading-7">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="my-3 space-y-1.5 pl-5 list-disc marker:text-[var(--accent-tech)]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3 space-y-1.5 pl-5 list-decimal marker:font-semibold marker:text-[var(--accent-tech)]">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-[var(--text-secondary)] leading-6">
              {children}
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-[var(--text)]">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-[var(--text-secondary)]">{children}</em>
          ),
          code: ({ className, children }) => {
            const isBlock = className?.includes('language-');
            if (isBlock) {
              return (
                <pre className="my-4 p-4 bg-[#1c1917] text-[#f5f5f4] rounded-lg overflow-x-auto text-sm font-mono">
                  <code className={className}>{children}</code>
                </pre>
              );
            }
            return (
              <code className="px-1.5 py-0.5 bg-[var(--bg-secondary)] text-[var(--accent-tech)] rounded font-mono text-[13px]">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-4 p-4 bg-[#1c1917] text-[#f5f5f4] rounded-lg overflow-x-auto text-sm font-mono">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="w-full text-sm border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[var(--bg-secondary)]">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-2.5 text-left font-semibold text-[var(--text)] border-b border-[var(--border-strong)] whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-2.5 border-b border-[var(--border)] text-[var(--text-secondary)] align-top">
              {children}
            </td>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-4 pl-4 border-l-4 border-[var(--accent-tech)] bg-[var(--accent-tech-soft)] py-2 pr-3 rounded-r-lg text-[var(--text-secondary)] italic">
              {children}
            </blockquote>
          ),
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-tech)] font-medium hover:underline"
            >
              {children}
            </a>
          ),
          hr: () => (
            <hr className="my-6 border-[var(--border)]" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
