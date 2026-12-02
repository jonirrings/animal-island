import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * 组件文档。一份 MDX 服务四个框架路由，
 * 页面差异由 `/components/<framework>/<component>` 的 framework 段决定。
 */
const components = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/components' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** 例如 P0 试点、稳定、机制验证。 */
    status: z.string().optional(),
    /** 组件索引页的排序，未填则按标题。 */
    order: z.number().optional(),
  }),
});

export const collections = { components };
