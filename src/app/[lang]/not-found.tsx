import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import NotFoundContent from '@/components/NotFoundContent'

export const metadata: Metadata = { title: '404' }

export default function NotFound() {
  return (
    <>
      <Header />
      <NotFoundContent />
      <Footer />
    </>
  )
}
