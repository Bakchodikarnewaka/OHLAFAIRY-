// Re-mounts on every navigation → smooth fade/slide page transition
export default function Template({ children }: { children: React.ReactNode }) { return <div className="page-in">{children}</div>; }
