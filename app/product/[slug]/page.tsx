import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/data';
import { inr } from '@/lib/site';
import AddToCart from '@/components/AddToCart';
import ProductMedia from '@/components/ProductMedia';
import ShareButton from '@/components/ShareButton';
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  return { title: p?.seoTitle || p?.name || 'Product', description: p?.seoDescription || p?.description?.slice(0, 150) };
}
export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug); if (!p) notFound();
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images, description: p.description,
    offers: { '@type': 'Offer', priceCurrency: 'INR', price: p.price, availability: p.variants.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } };
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 grid md:grid-cols-2 gap-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ProductMedia name={p.name} images={p.images} videoUrl={p.videoUrl} model3dUrl={p.model3dUrl} />
      <div className="md:sticky md:top-28 self-start">
        <h1 className="font-display text-3xl">{p.name}</h1>
        <p className="mt-2 text-lg"><b>{inr(p.price)}</b> {p.mrp > p.price && <s className="text-neutral-500 text-base ml-2">{inr(p.mrp)}</s>}</p>
        <p className="mt-6 text-sm leading-relaxed text-neutral-700 whitespace-pre-line">{p.description}</p>
        {(p.fabric || p.fitType) && <p className="mt-4 text-sm text-neutral-600">{[p.fabric, p.fitType].filter(Boolean).join(' · ')}</p>}
        <AddToCart productId={p.id} variants={p.variants} />
        <ShareButton title={p.name} path={`/product/${p.slug}`} />
      </div>
    </div>
  );
}
