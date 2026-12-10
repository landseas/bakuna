"use client";

import Image from "next/image";

export default function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-teal-50 px-6">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center"
      >
        <Image
          src="/bakuna-logo.png"
          alt=""
          width={768}
          height={267}
          loading="eager"
          sizes="(max-width: 640px) 208px, 240px"
          className="h-auto w-52 sm:w-60"
        />
        <p className="mt-4 font-semibold text-teal-700">Loading...</p>
      </div>
    </main>
  );
}
