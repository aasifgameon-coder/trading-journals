export const metadata = { title: "Trading Journals" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#F5F7FA", color: "#182230", fontFamily: "system-ui, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
