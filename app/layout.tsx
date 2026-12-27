import './globals.css';
import type { Metadata } from 'next';
import AuthProvider from '@/components/AuthProvider';
import Intro from '@/components/Intro';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomNav from '@/components/BottomNav';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'OH LA FAIRY — Men’s Fashion', description: 'Premium men’s fashion. Luxury meets modern streetwear.' };
const seen = "try{if(sessionStorage.getItem('olf_intro'))document.documentElement.dataset.intro='seen'}catch(e){}";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: seen }} /></head>
      <body>
        <Intro />
        <AuthProvider>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
          <BottomNav />
        </AuthProvider>
      </body>
    </html>
  );
}
