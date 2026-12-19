'use client';
import { useRef, useState } from 'react';
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
// Unsigned upload straight to Cloudinary (photos, videos, 3D .glb). No Firebase Storage / billing needed.
export function uploadToCloudinary(file: File, onProgress?: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!CLOUD || !PRESET) return reject(new Error('Cloudinary setup pending: add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in Vercel, then Redeploy.'));
    const fd = new FormData(); fd.append('file', file); fd.append('upload_preset', PRESET);
    const x = new XMLHttpRequest(); x.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { try { const j = JSON.parse(x.responseText); if (x.status < 300 && j.secure_url) resolve(j.secure_url); else reject(new Error(j.error?.message || 'Upload failed')); } catch { reject(new Error('Upload failed')); } };
    x.onerror = () => reject(new Error('Network error during upload')); x.send(fd);
  });
}
export default function Uploader({ label, accept, multiple, onDone }: { label: string; accept: string; multiple?: boolean; onDone: (urls: string[]) => void }) {
  const [p, setP] = useState<number | null>(null); const [err, setErr] = useState(''); const ref = useRef<HTMLInputElement>(null);
  async function pick(files: FileList | null) {
    if (!files?.length) return; setErr(''); const urls: string[] = [];
    try { for (const f of Array.from(files)) { setP(0); urls.push(await uploadToCloudinary(f, setP)); } onDone(urls); } catch (e: any) { setErr(e.message); }
    setP(null); if (ref.current) ref.current.value = '';
  }
  return (
    <div className="space-y-1">
      <label className="btn-ghost !py-2 !px-4 cursor-pointer inline-block">{p === null ? label : `Uploading ${p}%…`}
        <input ref={ref} type="file" hidden accept={accept} multiple={multiple} disabled={p !== null} onChange={(e) => pick(e.target.files)} /></label>
      {p !== null && <div className="h-1 bg-silver/40 w-48"><div className="h-1 bg-accent transition-all" style={{ width: `${p}%` }} /></div>}
      {err && <p className="text-xs text-red-700 max-w-sm">{err}</p>}
    </div>
  );
}
