
import { MainNav } from "@/components/main-nav";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SignedIn, SignedOut } from "@clerk/nextjs";

export default function Home() {
  return (
    <>
      <MainNav /> 
      <section className="space-y-6 pb-8 pt-6 md:pb-12 md:pt-10 lg:py-32">
        <div className="container flex max-w-[64rem] flex-col items-center gap-4 text-center">
          <h1 className="font-heading text-3xl sm:text-5xl md:text-6xl lg:text-7xl">
            AI Powered Note-Taking App
          </h1>
          <p className="max-w-[42rem] leading-normal text-muted-foreground sm:text-xl sm:leading-8">
            Your smart assistant for organizing and enhancing your notes.
            Summarize, improve, and tag your notes with AI.
          </p>
          <div className="space-x-4">
            <SignedIn>
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ size: "lg" }))}
              >
                Go to Dashboard
              </Link>
            </SignedIn>
            <SignedOut>
              <Link
                href="/sign-up"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              >
                Sign Up
              </Link>
            </SignedOut>
          </div>
        </div>
      </section>
    </>
  );
}