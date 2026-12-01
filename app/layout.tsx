import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import 'lenis/dist/lenis.css'
import { SmoothScroll } from '@/components/smooth-scroll'
import { SanityLive } from '@/sanity/lib/live'
import { siteDescription, siteName, siteUrl } from '@/lib/site'
import './globals.css'

const archivo = Archivo({
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap',
})

const defaultTitle = 'GROU Asesores — Protección integral para empresas'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: '%s | GROU Asesores',
  },
  description: siteDescription,
  applicationName: siteName,
  generator: 'v0.app',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: siteUrl,
    siteName,
    title: defaultTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: defaultTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    // Google pide un favicon cuadrado y recomienda más de 48px: declara varios
    // tamaños para que elija el mejor, y `app/favicon.ico` cubre el respaldo
    // histórico que buscan los buscadores y los lectores de feeds.
    icon: [
      {url: '/icon-g-32.png', sizes: '32x32', type: 'image/png'},
      {url: '/icon-g-48.png', sizes: '48x48', type: 'image/png'},
      {url: '/icon-g-96.png', sizes: '96x96', type: 'image/png'},
      {url: '/icon-g-192.png', sizes: '192x192', type: 'image/png'},
    ],
    apple: [{url: '/icon-g-180.png', sizes: '180x180', type: 'image/png'}],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={archivo.variable}>
      <body className="antialiased">
        {/* Sin JavaScript, los bloques con aparición al scroll quedarían con la
            opacidad 0 que les deja el SSR. Este CSS solo se aplica cuando el
            navegador no ejecuta scripts. */}
        <noscript>
          <style>{'[data-reveal]{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>
        <SmoothScroll>{children}</SmoothScroll>
        <SanityLive />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
