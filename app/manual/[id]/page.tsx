"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ManualDetail({ params }: { params: { id: string } }) {
  const [manual, setManual] = useState<any>(null);
  const [likes, setLikes] = useState(0);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadData() {
      try {
        const mRes = await fetch(`/api/manuals?q=`);
        const all = await mRes.json();
        const m = all.find((item: any) => item.id === parseInt(params.id));
        setManual(m);

        const lRes = await fetch(`/api/manuals/${params.id}/likes`);
        const lData = await lRes.json();
        setLikes(lData.count);

        const cRes = await fetch(`/api/manuals/${params.id}/comments`);
        const cData = await cRes.json();
        setComments(cData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [params.id]);

  const handleLike = async () => {
    const res = await fetch(`/api/manuals/${params.id}/likes`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setLikes(data.status === 'liked' ? likes + 1 : likes - 1);
    } else {
      alert("Přihlaste se pro lajkování!");
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment) return;
    const res = await fetch(`/api/manuals/${params.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newComment }),
    });
    if (res.ok) {
      const cRes = await fetch(`/api/manuals/${params.id}/comments`);
      setComments(await cRes.json());
      setNewComment('');
    } else {
      alert("Přihlaste se pro komentování!");
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-mono uppercase">Načítám detail...</div>;
  if (!manual) return <div className="min-h-screen flex items-center justify-center font-mono uppercase">Návod nenalezen.</div>;

  const content = JSON.parse(manual.content);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-mono">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => router.push('/archive')} className="mb-8 text-xs font-bold uppercase underline hover:text-blue-600">
          ← Zpět k archivu
        </button>

        <div className="bg-white border-2 border-slate-900 p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex justify-between items-start mb-6">
            <div className="flex flex-wrap gap-2">
              {manual.tags.map((t: string) => (
                <span key={t} className="px-2 py-1 bg-slate-200 text-[10px] font-bold uppercase rounded">{t}</span>
              ))}
            </div>
            <button onClick={handleLike} className="px-4 py-2 bg-pink-100 text-pink-600 border-2 border-pink-600 font-bold uppercase text-xs hover:bg-pink-600 hover:text-white transition-all">
              ❤️ {likes} luvs
            </button>
          </div>

          <h1 className="text-3xl font-black uppercase mb-6 border-b-4 border-slate-900 pb-2">{manual.title}</h1>

          <div className="space-y-8">
            <section>
              <h3 className="text-sm font-black uppercase text-blue-600 mb-2">Overview</h3>
              <p className="text-slate-700 leading-relaxed">{content.overview}</p>
            </section>
            <section>
              <h3 className="text-sm font-black uppercase text-blue-600 mb-2">Quick Start</h3>
              <ul className="list-decimal list-inside space-y-2">
                {content.quickStart.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </section>
            <section>
              <h3 className="text-sm font-black uppercase text-blue-600 mb-2">Details</h3>
              <p className="text-slate-700 whitespace-pre-wrap">{content.details}</p>
            </section>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 bg-red-50 border border-red-200">
                <h3 className="text-sm font-black uppercase text-red-600 mb-2">⚠️ Warnings</h3>
                <ul className="list-disc list-inside text-sm text-red-800">{content.warnings.map((w: string, i: number) => <li key={i}>{w}</li>)}</ul>
              </div>
              <div className="p-4 bg-green-50 border border-green-200">
                <h3 className="text-sm font-black uppercase text-green-600 mb-2">🛠️ Troubleshooting</h3>
                <ul className="list-disc list-inside text-sm text-green-800">{content.troubleshooting.map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>
              </div>
            </div>
          </div>

          <div className="mt-12 border-t-2 border-slate-200 pt-8">
            <h3 className="text-xl font-black uppercase mb-6">Diskuse</h3>
            <form onSubmit={handleComment} className="flex gap-2 mb-8">
              <input 
                type="text" 
                value={newComment} 
                onChange={(e) => setNewComment(e.target.value)} 
                placeholder="Přidej svůj názor..." 
                className="flex-1 p-3 border-2 border-slate-300 outline-none"
              />
              <button className="px-6 py-3 bg-slate-900 text-white font-bold uppercase text-xs shadow-[4px_4px_0px_0px_rgba(59,130,246,1)]">Odeslat</button>
            </form>
            <div className="space-y-4">
              {comments.map((c: any) => (
                <div key={c.id} className="p-3 bg-slate-100 border-l-4 border-slate-400 text-sm">
                  <span className="font-bold block mb-1 uppercase text-[10px]">Uživatel #{c.userId}</span>
                  {c.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
