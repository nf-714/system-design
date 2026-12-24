import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getNavCourses } from "@/lib/curriculum";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ProgressProvider } from "@/components/providers/progress-provider";
import { SiteShell } from "@/components/layout/site-shell";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Engineering Curriculum — Interactive Self-Hosted Courses",
    template: "%s | Engineering Curriculum",
  },
  description:
    "Self-hosted, first-principles engineering courses: system design, distributed systems, and data-intensive application architecture with worked examples, diagrams, and practice questions.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('gsd-theme');
    var theme = (stored === 'light' || stored === 'dark')
      ? stored
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.style.colorScheme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const courses = getNavCourses();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          <ProgressProvider>
            <SiteShell courses={courses}>{children}</SiteShell>
          </ProgressProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
