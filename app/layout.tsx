import { sitePath } from '@/lib/paths'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Brand, Navigation } from '@/components/navigation'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'SolarAtlas · The rise of solar energy', template: '%s · SolarAtlas' },
  description: 'Explore how solar power grew, what it costs, and what it could generate on your own roof.',
  icons: { icon: sitePath('/assets/solaratlas.svg') },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Navigation />
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div className="shell footer-layout">
            <div>
              <Brand />
              <p>Explore how solar grew, what it costs, and what a rooftop could generate.</p>
            </div>
            <nav aria-label="Footer">
              <Link href="/growth/" prefetch={false}>Growth <ArrowUpRight aria-hidden size={14} /></Link>
              <Link href="/cost/" prefetch={false}>Cost <ArrowUpRight aria-hidden size={14} /></Link>
              <Link href="/studio/" prefetch={false}>Solar Studio <ArrowUpRight aria-hidden size={14} /></Link>
              <Link href="/technology/" prefetch={false}>Technology <ArrowUpRight aria-hidden size={14} /></Link>
              <Link href="/india/" prefetch={false}>India <ArrowUpRight aria-hidden size={14} /></Link>
              <Link href="/data/" prefetch={false}>Sources & downloads <ArrowUpRight aria-hidden size={14} /></Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  )
}
