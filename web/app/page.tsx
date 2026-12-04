import { HeroSection } from "@/components/hero/hero-section"
import { SiteHeader } from "@/components/site-header"

export default function Page() {
  return (
    <div className="min-h-svh bg-platform">
      <SiteHeader />
      <main id="main-content">
        <HeroSection />
      </main>
    </div>
  )
}
