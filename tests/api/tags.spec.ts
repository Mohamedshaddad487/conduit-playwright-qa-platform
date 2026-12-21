import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import type { ArticlesEnvelope, TagsEnvelope } from '../../src/types/api';

test(
  'tags endpoint returns 200 with a list of tags',
  { tag: '@critical' },
  async ({ anonymousApi }) => {
    const response = await anonymousApi.tags.list();

    expect(response.status()).toBe(200);
    const body = (await response.json()) as TagsEnvelope;
    expect(Array.isArray(body.tags)).toBe(true);
  },
);

test("the tag list includes a new article's tags", async ({ api, anonymousApi }) => {
  const tags = [uniqueTag(), uniqueTag()];
  await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: tags });

  const response = await anonymousApi.tags.list();

  expect(response.status()).toBe(200);
  const body = (await response.json()) as TagsEnvelope;
  expect(body.tags).toEqual(expect.arrayContaining(tags));
});

test('a tag used by two articles is listed once', async ({ api, otherApi, anonymousApi }) => {
  const tag = uniqueTag();
  await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] });
  await seedArticle(otherApi.articles, { ...uniqueNewArticle(), tagList: [tag] });

  const response = await anonymousApi.tags.list();

  expect(response.status()).toBe(200);
  const { tags } = (await response.json()) as TagsEnvelope;
  expect(tags.filter((t) => t === tag)).toEqual([tag]);
});

test('filtering the global feed by tag returns only the articles with that tag', async ({
  api,
  anonymousApi,
}) => {
  const tag = uniqueTag();
  const tagged = [
    await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] }),
    await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag, uniqueTag()] }),
  ];
  await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [uniqueTag()] });

  const response = await anonymousApi.articles.list({ tag });

  expect(response.status()).toBe(200);
  const { articles, articlesCount } = (await response.json()) as ArticlesEnvelope;
  expect(articlesCount).toBe(2);
  expect(articles.map((a) => a.slug).sort()).toEqual(tagged.map((a) => a.slug).sort());
  for (const article of articles) {
    expect(article.tagList).toContain(tag);
  }
});
