import type { MetadataRoute } from 'next';

const baseUrl = 'https://www.uzcodehub.tech';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/courses', '/roadmap', '/projects', '/daily', '/badges', '/forum', '/about'].map(
    (route) => ({
      url: `${baseUrl}${route}`,
    }),
  );
}
