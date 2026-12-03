import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavLink from "@/app/components/nav-link";
import { AuthButtons } from "@/app/components/auth-buttons";
import { isAuthenticationConfigured } from "@/lib/auth";
import { getCurrentSession } from "@/lib/session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sklep",
  description: "Sklep internetowy",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();

  return (
    <html lang="pl" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <nav className="navigation">
          <NavLink href="/">Sklep</NavLink>
          <NavLink href="/product-list">Produkty</NavLink>
          <NavLink href="/basket">Koszyk</NavLink>
          <NavLink href="/order-history">Historia zamówień</NavLink>
          <NavLink href="/about">O projekcie</NavLink>
          <NavLink href="/catalog">Kategorie</NavLink>
          <AuthButtons
            userName={session?.user.name ?? null}
            configured={isAuthenticationConfigured()}
          />
        </nav>
        {children}
      </body>
    </html>
  );
}
