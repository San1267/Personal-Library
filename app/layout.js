import "./globals.css";

export const metadata = {
  title: "AI Bookmarks and Notes",
  description: "A local-first AI bookmark and notes RAG app.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
