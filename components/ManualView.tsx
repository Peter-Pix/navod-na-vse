import MarkdownRenderer from '@/components/MarkdownRenderer';
import { cleanStep } from '@/lib/utils';

export interface ManualContent {
  overview: string;
  quickStart: string[];
  details: string;
  warnings: string[];
  troubleshooting: string[];
}

interface ManualViewProps {
  title: string;
  content: ManualContent;
  tags?: string[];
}

export default function ManualView({ title, content, tags }: ManualViewProps) {
  return (
    <div className="card p-6 md:p-10">
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {tags.map((tag) => (
            <span key={tag} className="tag">#{tag}</span>
          ))}
        </div>
      )}

      <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-8 pb-4 border-b border-[var(--border)]">
        {title}
      </h2>

      <div className="space-y-10">
        <section>
          <h3 className="manual-section-title">Úvod</h3>
          <div className="prose-custom">
            <MarkdownRenderer content={content.overview} />
          </div>
        </section>

        <section>
          <h3 className="manual-section-title">Rychlý start</h3>
          <div className="space-y-3">
            {content.quickStart.map((step, i) => (
              <div key={i} className="flex gap-3 items-start">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[var(--accent-tech)] text-white flex items-center justify-center text-xs font-bold mt-0.5">
                  {i + 1}
                </span>
                <div className="flex-1 prose-custom">
                  <MarkdownRenderer content={cleanStep(step)} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="manual-section-title">Podrobný návod</h3>
          <div className="prose-custom">
            <MarkdownRenderer content={content.details} />
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="p-5 bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-lg">
            <h3 className="text-sm font-bold text-[var(--danger)] mb-3">⚠️ Varování</h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {content.warnings.map((w, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[var(--danger)] mt-0.5">•</span>
                  <div className="flex-1 prose-custom">
                    <MarkdownRenderer content={w} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="p-5 bg-[var(--success-soft)] border border-[var(--success-border)] rounded-lg">
            <h3 className="text-sm font-bold text-[var(--success)] mb-3">✓ Řešení problémů</h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {content.troubleshooting.map((t, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[var(--success)] mt-0.5">•</span>
                  <div className="flex-1 prose-custom">
                    <MarkdownRenderer content={t} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
