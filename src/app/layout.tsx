import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Plásticos Sustentables | Gestión de tareas",
  description: "Sistema de gestión de tareas de Plásticos Sustentables.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
