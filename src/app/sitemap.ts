import type { MetadataRoute } from "next";
import { getNavCourses } from "@/lib/curriculum";
import { absoluteUrl } from "@/lib/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = getNavCourses().flatMap((course) => [
    course.href,
    ...course.modules.flatMap((mod) => [
      `${course.href}/${mod.slug}`,
      ...mod.lessons.map((lesson) => lesson.href),
    ]),
  ]);
  return ["/", ...paths].map((path) => ({ url: absoluteUrl(path) }));
}
