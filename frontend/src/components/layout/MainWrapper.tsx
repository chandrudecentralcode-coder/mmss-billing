"use client";

import dynamic from "next/dynamic";

// Renders page content client-side only, so browser-extension SVG attribute
// injections (e.g. UlaaDark) never create a server/client HTML mismatch.
const ClientMain = dynamic(() => import("./ClientMain"), { ssr: false, loading: () => null });

export default function MainWrapper({ children }: { children: React.ReactNode }) {
  return <ClientMain>{children}</ClientMain>;
}
