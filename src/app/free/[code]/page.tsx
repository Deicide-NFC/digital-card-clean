import type { Metadata } from "next";
import CardOrderBuilder from "@/app/order/CardOrderBuilder";
import { isFreeCode } from "@/lib/guard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Make your card", robots: { index: false, follow: false } };

export default function FreeCardPage({ params }: { params: { code: string } }) {
  if (!isFreeCode(params.code)) {
    // Deliberately no link back to the home page, which shows prices.
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-bold">This link isn&apos;t active.</h1>
        <p className="mt-3 text-slate-600">Please ask the person who sent it for a new one.</p>
      </main>
    );
  }
  return <CardOrderBuilder freeCode={params.code} />;
}
