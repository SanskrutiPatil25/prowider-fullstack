import "./globals.css";
export const metadata = { title: "Prowider" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><nav className="flex gap-4 border-b bg-white p-4 text-indigo-700"><b>Prowider</b>
    <a href="/request-service">Request service</a><a href="/dashboard">Dashboard</a><a href="/test-tools">Test tools</a></nav>
    <main className="mx-auto max-w-6xl p-4">{children}</main></body></html>;
}
