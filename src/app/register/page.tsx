"use client";

import React, { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function RegisterRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams.toString();
    router.replace(query ? `/login?${query}` : "/login");
  }, [router, searchParams]);

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-kalvium-bg dark:bg-kalvium-dark-bg px-6">
      <div className="w-full max-w-xs space-y-3 text-center">
        <div className="mx-auto h-8 w-40 rounded-lg bg-kalvium-surface-alt dark:bg-kalvium-dark-surface-alt animate-pulse" />
        <p className="text-sm text-kalvium-muted dark:text-kalvium-dark-muted">
          Taking you to Google sign-in...
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] flex items-center justify-center bg-kalvium-bg dark:bg-kalvium-dark-bg" />
      }
    >
      <RegisterRedirectContent />
    </Suspense>
  );
}
