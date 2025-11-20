import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Samvaad | Disaster-Resilient P2P Chat",
  description: "Local-first chat protocol using CRDT merges and WebRTC peer discovery",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-slate-100 font-mono">
        <div className="min-h-screen grid-bg">
          {children}
        </div>
      </body>
    </html>
  );
}

