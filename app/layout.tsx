import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'PRIP · Portfolio intelligence', description: 'Historical performance, risk and scenario analysis for Indian portfolios' };
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
