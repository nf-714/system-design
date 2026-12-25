import { getNavCourses } from "@/lib/curriculum";
import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Engineering Curriculum: self-hosted engineering courses";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  const courses = getNavCourses();
  const lessonCount = courses
    .flatMap((course) => course.modules)
    .reduce((sum, mod) => sum + mod.lessons.length, 0);

  return renderOgImage({
    eyebrow: "Self-hosted courses",
    title: "System design and data-intensive applications",
    details: [`${courses.length} courses`, `${lessonCount} lessons`],
  });
}
