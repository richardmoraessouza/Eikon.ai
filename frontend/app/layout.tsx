"use client";

import "./globals.css";
import "@/styles/themes.css";
import { AuthProvider } from "@/contexts/AuthContext/AuthContext";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { setupAxiosInterceptors } from "@/config/axiosConfig";
import { useTheme } from "@/hooks/useTheme/useTheme";

setupAxiosInterceptors();

const CLIENT_ID: string =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '';
if (!CLIENT_ID) {
  throw new Error(
    "Missing NEXT_PUBLIC_GOOGLE_CLIENT_ID or VITE_GOOGLE_CLIENT_ID environment variable. Google OAuth cannot be initialized."
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useTheme();

  return (
    <html lang="en">
      <body>
        <GoogleOAuthProvider clientId={CLIENT_ID}>
          <AuthProvider>{children}</AuthProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}