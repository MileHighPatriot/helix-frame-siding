import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { company, formRoutes, nav, secondaryNav, services } from "@/lib/content";
import { cn } from "cn";

export function SiteFooter() {
  return (
    <footer className="ink relative isolate overflow-hidden">
      <div aria-hidden className="frame-wall pointer-events-none absolute inset-x-0 top-0 h-[26rem] overflow-hidden md:h-[30rem]">
        <svg viewBox="0 0 1220 420" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
          <rect className="wall-plate" style={{ "--i": 0 } as CSSProperties} x="0" y="396" width="1220" height="22" />
          <rect className="wall-plate" style={{ "--i": 1 } as CSSProperties} x="0" y="2" width="1220" height="18" />
          <rect className="wall-plate" style={{ "--i": 2 } as CSSProperties} x="0" y="20" width="1220" height="18" />
          <rect className="wall-stud" style={{ "--i": 3 } as CSSProperties} x="0" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 4 } as CSSProperties} x="100" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 5 } as CSSProperties} x="200" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 6 } as CSSProperties} x="300" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 7 } as CSSProperties} x="400" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 8 } as CSSProperties} x="900" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 9 } as CSSProperties} x="1000" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 10 } as CSSProperties} x="1100" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 11 } as CSSProperties} x="1200" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 12 } as CSSProperties} x="460" y="38" width="20" height="358" />
          <rect className="wall-stud" style={{ "--i": 13 } as CSSProperties} x="480" y="170" width="20" height="226" />
          <rect className="wall-stud" style={{ "--i": 14 } as CSSProperties} x="820" y="170" width="20" height="226" />
          <rect className="wall-stud" style={{ "--i": 15 } as CSSProperties} x="840" y="38" width="20" height="358" />
          <rect className="wall-plate" style={{ "--i": 16 } as CSSProperties} x="480" y="120" width="360" height="50" />
          <rect className="wall-plate" style={{ "--i": 17 } as CSSProperties} x="500" y="300" width="320" height="20" />
          <rect className="wall-stud" style={{ "--i": 18 } as CSSProperties} x="600" y="38" width="20" height="82" />
          <rect className="wall-stud" style={{ "--i": 19 } as CSSProperties} x="600" y="320" width="20" height="76" />
          <rect className="wall-stud" style={{ "--i": 20 } as CSSProperties} x="700" y="38" width="20" height="82" />
          <rect className="wall-stud" style={{ "--i": 21 } as CSSProperties} x="700" y="320" width="20" height="76" />
        </svg>
      </div>
      <div className="shell relative py-20 md:py-28">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div>
            <p className="eyebrow">Start with the address</p>
            <p className="display-lg mt-5 max-w-4xl">
              Tell us the house and the work. <span className="text-muted-foreground">We will tell you who touches it.</span>
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
            <Link href="/estimates" prefetch={false} className={buttonVariants({ size: "lg" })}>
              Get an estimate
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <Link href="/studio" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Open the design studio
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-10 border-t border-border pt-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">
              Framing and siding for Denver and the Front Range. Helix self-performs the structure and the skin, and schedules a bench of trades for the rest.
            </p>
          </div>
          <FooterColumn title="Services" links={services.map((service) => ({ href: `/services/${service.slug}`, label: service.name }))} />
          <FooterColumn title="Company" links={[...nav.filter((item) => item.href !== "/services"), ...secondaryNav.slice(0, 2)]} />
          <FooterColumn title="Requests" links={secondaryNav.slice(2)} />
          <div>
            <p className="label-mono">Shop</p>
            <address className="mt-4 text-sm leading-6 not-italic">
              {company.city}
              <br />
              <span className="text-muted-foreground">{company.hours}</span>
            </address>
            <p className="mt-4 text-sm leading-6">
              <a className="transition-colors hover:text-copper" href={company.phoneHref}>
                {company.phone}
              </a>
              <br />
              <a className="transition-colors hover:text-copper" href={`mailto:${company.email}`}>
                {company.email}
              </a>
            </p>
          </div>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="shell pt-6 text-sm leading-6 text-muted-foreground">
          Concept project designed by 5280 Web Solutions. Helix is fictional; people, reviews, and details are illustrative.
        </p>
        <div className="shell flex flex-col gap-2 py-6 font-mono text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Helix Frame & Siding</p>
          <p>Registration {company.registration} · {company.area}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <div>
      <p className="label-mono">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              prefetch={formRoutes.includes(link.href) ? false : undefined}
              className={cn("text-foreground/85 transition-colors hover:text-copper")}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
