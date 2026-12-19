'use client';
import { createElement, useState } from 'react';
import Script from 'next/script';
import { optimg, videoPoster } from '@/lib/media';
export default function ProductMedia({ name, images, videoUrl, model3dUrl }: { name: string; images: string[]; videoUrl?: string; model3dUrl?: string }) {
  const tabs: [string, string][] = [['photos', 'Photos'], ...(videoUrl ? [['video', 'Video'] as [string, string]] : []), ...(model3dUrl ? [['3d', '3D view'] as [string, string]] : [])];
  const [tab, setTab] = useState('photos');
  return (
    <div>
      {tabs.length > 1 && <div className="flex gap-2 mb-3 text-xs uppercase tracking-widest">{tabs.map(([k, l]) =>
        <button key={k} onClick={() => setTab(k)} className={`px-3 py-1 border transition ${tab === k ? 'bg-ink text-ivory' : 'border-silver'}`}>{l}</button>)}</div>}
      {tab === 'photos' && (images.length ? <div className="grid gap-3">{images.map((u) => <img key={u} src={optimg(u, 1000)} alt={name} loading="lazy" className="w-full" />)}</div> : <div className="aspect-[3/4] bg-silver/30" />)}
      {tab === 'video' && videoUrl && <video src={videoUrl} poster={videoPoster(videoUrl) || undefined} controls autoPlay muted loop playsInline className="w-full bg-black" />}
      {tab === '3d' && model3dUrl && (<>
        <Script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js" strategy="afterInteractive" />
        {createElement('model-viewer', { src: model3dUrl, alt: `${name} 3D`, 'camera-controls': '', 'auto-rotate': '', ar: '', 'shadow-intensity': '1', style: { width: '100%', height: '520px', background: '#e9e2d4' } })}
        <p className="text-xs text-neutral-500 mt-2">Drag to rotate · pinch to zoom</p></>)}
    </div>
  );
}
