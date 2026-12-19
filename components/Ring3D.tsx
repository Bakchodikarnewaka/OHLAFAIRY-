// Pure-CSS 3D rotating showcase ring (no JS needed)
export default function Ring3D({ items }: { items: { img: string; href: string; name: string }[] }) {
  let list = items; while (list.length < 6) list = [...list, ...items];
  const n = list.length; const r = Math.round(100 / Math.tan(Math.PI / n)) + 70;
  return (
    <div className="ring-wrap">
      <div className="ring" style={{ ['--n' as any]: n, ['--r' as any]: `${r}px` }}>
        {list.map((it, i) => (
          <a key={i} href={it.href} className="ring-item" style={{ ['--i' as any]: i }} aria-label={it.name}><img src={it.img} alt={it.name} loading="lazy" /></a>
        ))}
      </div>
    </div>
  );
}
