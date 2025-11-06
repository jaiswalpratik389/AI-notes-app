// app/dashboard/page.tsx
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { MainNav } from "@/components/main-nav";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { NoteCard } from "@/components/note-card"; 
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { Suspense } from "react";
import { Loader2 } from "lucide-react"; 

export type Note = {
  id: string;
  userId: string;
  title: string;
  content: string;
  tags: string[] | null;
  summary: string | null;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
};

async function getNotes(userId: string): Promise<Note[]> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/notes`, {
    headers: {
    },
    cache: "no-store", 
  });

  if (!res.ok) {
    console.error("Failed to fetch notes:", res.statusText);
    return [];
  }
  return res.json();
}

export default async function DashboardPage() {
  const user = await currentUser();

  if (!user || !user.id) {
    redirect("/");
    return null; 
  }

  const notes = await getNotes(user.id);

  return (
    <>
      <MainNav />
      <div className="container py-8">
        <h1 className="text-3xl font-bold">Welcome, {user.firstName || "User"}!</h1>
        <p className="mt-2 text-muted-foreground">Manage your AI Notes here.</p>

        <div className="mt-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Your Notes</h2>
          <Dialog>
            <DialogTrigger asChild>
              <Link
                href="#" 
                className={cn(buttonVariants({ variant: "default" }))}
              >
                Create New Note
              </Link>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[800px]">
              <DialogHeader>
                <DialogTitle>Create New Note</DialogTitle>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </div>

        <Suspense fallback={<div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {notes.length === 0 ? (
              <p className="col-span-full text-center text-muted-foreground">No notes yet. Start by creating one!</p>
            ) : (
              notes.map((note) => (
                <NoteCard key={note.id} note={note} />
              ))
            )}
          </div>
        </Suspense>
      </div>
    </>
  );
}