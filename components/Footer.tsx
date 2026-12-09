import { SITE } from '@/lib/site';
export default function Footer() {
  return (
    <footer className="bg-ink text-ivory mt-24">
      <div className="mx-auto max-w-7xl px-4 py-14 grid gap-8 md:grid-cols-3">
        <div><h2 className="font-display text-2xl tracking-[0.3em]">OH LA FAIRY</h2><p className="text-silver text-sm mt-3">Premium men’s fashion.</p></div>
        <div className="text-sm space-y-2"><p className="uppercase tracking-widest text-silver">Follow</p>
          <a className="block hover:underline" href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
          <a className="block hover:underline" href={SITE.youtube} target="_blank" rel="noopener noreferrer">YouTube</a>
          <a className="block hover:underline" href={SITE.facebook} target="_blank" rel="noopener noreferrer">Facebook</a></div>
        <div className="text-sm space-y-2"><p className="uppercase tracking-widest text-silver">Support</p>
          <a className="block hover:underline" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
      </div>
      <p className="text-center text-xs text-silver pb-6">© {new Date().getFullYear()} OH LA FAIRY</p>
    </footer>
  );
}
