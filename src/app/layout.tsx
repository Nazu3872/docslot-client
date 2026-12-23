import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DocSlot — Doctor Appointment Booking",
    template: "%s · DocSlot",
  },
  description:
    "Find the right doctor, lock a time slot that suits you and pay securely online. DocSlot makes booking doctor appointments simple for patients, doctors and clinics.",
  applicationName: "DocSlot",
  keywords: ["doctor appointment", "book doctor", "online consultation", "DocSlot"],
};

export const viewport: Viewport = {
  themeColor: "#0B5D54",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-cream font-sans text-ink antialiased">
        <AuthProvider>{children}</AuthProvider>
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{ style: { fontFamily: '"DM Sans", sans-serif' } }}
        />
      </body>
    </html>
  );
}
