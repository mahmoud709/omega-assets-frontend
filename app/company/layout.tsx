// This is a route group layout that completely bypasses the root layout.
// The page.tsx renders its own <html> and <body> tags.
export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
