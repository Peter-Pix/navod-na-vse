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
    <div className="bg-white border-2 border-slate-900 p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 bg-slate-100 text-[10px] font-bold uppercase rounded-full text-slate-600 border border-slate-200"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <h2 className="text-3xl md:text-4xl font-black uppercase mb-8 border-b-4 border-slate-900 pb-3 leading-tight">
        {title}
      </h2>

      <div className="space-y-12">
        <section>
          <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Úvod</h3>
          <MarkdownRenderer content={content.overview} />
        </section>

        <section>
          <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Rychlý start</h3>
          <div className="space-y-3">
            {content.quickStart.map((step, i) => (
              <div key={i} className="flex gap-3 items-start">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[8px] font-bold mt-1">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <MarkdownRenderer content={cleanStep(step)} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Podrobný návod</h3>
          <MarkdownRenderer content={content.details} />
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="p-5 bg-red-50 border border-red-200 rounded-xl">
            <h3 className="text-sm font-black uppercase text-red-700 tracking-wider mb-3">Varování</h3>
            <ul className="space-y-2.5 text-sm text-red-800">
              {content.warnings.map((w, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-red-500 mt-0.5">•</span>
                  <div className="flex-1">
                    <MarkdownRenderer content={w} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="p-5 bg-green-50 border border-green-200 rounded-xl">
            <h3 className="text-sm font-black uppercase text-green-700 tracking-wider mb-3">Řešení problémů</h3>
            <ul className="space-y-2.5 text-sm text-green-800">
              {content.troubleshooting.map((t, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-green-500 mt-0.5">•</span>
                  <div className="flex-1">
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
