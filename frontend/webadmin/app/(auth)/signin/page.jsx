import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import SignInForm from "@/components/auth/SignInForm";

export const metadata = {
  title: "Sign in",
};

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <Image
        src="/garikai_thumbnail4.png"
        alt="Garikai Realty"
        width={44}
        height={44}
        className="h-11 w-11 rounded-full border-2 border-primary/40 object-cover shadow-sm"
      />
      <div>
        <p className="font-heading text-base font-bold tracking-tight">Garikai Realty</p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Administration
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <Image
        src="/garikai_thumbnail4.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-slate-950/65" />

      <section className="relative z-10 flex min-h-[max(100vh,700px)] items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[380px] rounded-2xl border border-white/60 bg-card/65 p-6 shadow-2xl backdrop-blur-md sm:p-7">
          <div className="mb-6">
            <BrandMark />
          </div>

          <SignInForm />

          <div className="mt-5 flex items-start gap-2.5 border-t border-border pt-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-5 text-muted-foreground">
              Administration access is granted according to the role on your user profile.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
