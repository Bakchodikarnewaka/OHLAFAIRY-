import { barcodeRects } from '@/lib/barcode';
export default function Barcode({ value, height = '13mm' }: { value: string; height?: string }) {
  const { rects, total } = barcodeRects(value);
  return (
    <div style={{ textAlign: 'center' }}>
      <svg viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" style={{ width: '100%', height, display: 'block' }} shapeRendering="crispEdges">
        {rects.map((r, i) => <rect key={i} x={r.x} y={0} width={r.w} height={1} fill="#000" />)}
      </svg>
      <div style={{ fontFamily: 'monospace', fontSize: '10px', letterSpacing: '2px' }}>{value}</div>
    </div>
  );
}
