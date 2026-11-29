import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Page not found',
}

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="min-h-svh flex flex-col items-center justify-center px-6 text-center">
        <p className="font-akira text-7xl md:text-9xl text-primary">404</p>
        <h1 className="font-neue-semibold text-2xl md:text-3xl text-primary mt-6">This page doesn&apos;t exist</h1>
        <p className="font-neue text-primary/70 mt-3 max-w-md">
          The page you are looking for may have been moved or deleted.
        </p>
        <div className="flex flex-wrap justify-center gap-4 mt-10">
          <Link href="/" className="px-6 py-3 bg-primary text-secondary font-semibold uppercase tracking-widest text-sm">
            Home
          </Link>
          <Link href="/projects" className="px-6 py-3 border border-primary text-primary font-semibold uppercase tracking-widest text-sm">
            See my projects
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
