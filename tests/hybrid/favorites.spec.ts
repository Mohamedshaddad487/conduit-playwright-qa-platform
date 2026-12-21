import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import type { ApiClients } from '../../src/fixtures';
import type { Article, ArticleEnvelope } from '../../src/types/api';

test('an article favorited in the UI has its favorites count raised in the API', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.favoriteButton).toHaveText(/Favorite Article \(0\)$/);

  await articlePage.favoriteButton.click();

  // The button flips only after the API has answered, so one API read is enough.
  await expect(articlePage.favoriteButton).toHaveText(/Unfavorite Article \(1\)$/);
  const response = await api.articles.get(slug);
  expect(response.status()).toBe(200);
  const { article } = (await response.json()) as ArticleEnvelope;
  expect(article).toMatchObject({ favorited: true, favoritesCount: 1 });
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});

async function getArticle(api: ApiClients, slug: string): Promise<Article> {
  const response = await api.articles.get(slug);
  expect(response.status()).toBe(200);
  return ((await response.json()) as ArticleEnvelope).article;
}

test('a signed-in user favorites and then unfavorites an article from its card, confirmed through the API each time', async ({
  authenticatedPage,
  api,
  otherApi,
  homePage,
}) => {
  const tag = uniqueTag();
  const { slug, title } = await seedArticle(otherApi.articles, {
    ...uniqueNewArticle(),
    tagList: [tag],
  });
  await homePage.gotoTag(tag);
  const card = homePage.articleCard(title);
  await expect(card.favoriteButton).toHaveText('0');

  // The count changes only after the API has answered, so one API read per step is enough.
  await card.favoriteButton.click();
  await expect(card.favoriteButton).toHaveText('1');
  expect(await getArticle(api, slug)).toMatchObject({ favorited: true, favoritesCount: 1 });

  await card.favoriteButton.click();
  await expect(card.favoriteButton).toHaveText('0');
  expect(await getArticle(api, slug)).toMatchObject({ favorited: false, favoritesCount: 0 });
  await expect(authenticatedPage).toHaveURL(`/tag/${tag}`);
});

test('a visitor who clicks the favorite button on an article card is sent to the sign-up page', async ({
  unauthenticatedPage,
  api,
  homePage,
}) => {
  const tag = uniqueTag();
  const { title } = await seedArticle(api.articles, { ...uniqueNewArticle(), tagList: [tag] });
  await homePage.gotoTag(tag);
  const card = homePage.articleCard(title);
  await expect(card.favoriteButton).toHaveText('0');

  await card.favoriteButton.click();

  await expect(unauthenticatedPage).toHaveURL('/register');
});

test('a visitor who clicks Favorite on an article page is sent to the sign-up page', async ({
  unauthenticatedPage,
  api,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(api.articles);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);

  await articlePage.favoriteButton.click();

  await expect(unauthenticatedPage).toHaveURL('/register');
});

test('an article unfavorited in the UI is back to 0 favorites in the API and in both favorite controls', async ({
  authenticatedPage,
  api,
  otherApi,
  articlePage,
}) => {
  const { slug, title } = await seedArticle(otherApi.articles);
  expect((await api.articles.favorite(slug)).status()).toBe(200);
  await articlePage.goto(slug);
  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.favoriteButton).toHaveText(/Unfavorite Article \(1\)$/);

  await articlePage.favoriteButton.click();

  await expect(articlePage.favoriteButton).toHaveText(/Favorite Article \(0\)$/);
  await expect(articlePage.favoriteButtonBelowBody).toHaveText(/Favorite Article \(0\)$/);
  expect(await getArticle(api, slug)).toMatchObject({ favorited: false, favoritesCount: 0 });
  await expect(authenticatedPage).toHaveURL(`/article/${slug}`);
});
