import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "NEXORA Business — Client workspace", description: "A simpler way to manage enquiries and appointments for independent salons and barbershops.", applicationName: "NEXORA" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }