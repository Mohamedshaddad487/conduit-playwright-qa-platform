import { randomUUID } from 'node:crypto';
import { uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import { expect, test } from '../../src/fixtures';

test(
  'a signed-in user can create an article and see it published',
  { tag: '@critical' },
  async ({ authenticatedPage, editorPage, articlePage, header, testUser }) => {
    const article = uniqueNewArticle();

    await editorPage.goto();
    await editorPage.publish(article);

    await expect(authenticatedPage).toHaveURL(/\/article\//);
    await expect(articlePage.title).toHaveText(article.title);
    await expect(articlePage.body).toHaveText(article.body);
    await expect(header.profileLink(testUser.username)).toBeVisible();
  },
);

test('an article published with tags shows them on the article page', async ({
  authenticatedPage,
  editorPage,
  articlePage,
}) => {
  const article = { ...uniqueNewArticle(), tagList: [uniqueTag(), uniqueTag()] };

  await editorPage.goto();
  await editorPage.publish(article);

  await expect(authenticatedPage).toHaveURL(/\/article\//);
  await expect(articlePage.title).toHaveText(article.title);
  // The API does not keep the order tags were entered in, so check the set.
  await expect(articlePage.tags).toHaveCount(article.tagList.length);
  for (const tag of article.tagList) {
    await expect(articlePage.tags.filter({ hasText: tag })).toBeVisible();
  }
});

test('the author edits a published article and sees the change', async ({
  authenticatedPage,
  articlePage,
  editorPage,
}) => {
  const article = uniqueNewArticle();
  const body = 'The body after editing.';
  await editorPage.goto();
  await editorPage.publish(article);
  await expect(articlePage.title).toHaveText(article.title);
  const articleUrl = authenticatedPage.url();

  await articlePage.editLink.click();
  // The editor fills itself from the article; wait for it before editing.
  await expect(editorPage.title).toHaveValue(article.title);
  await editorPage.fillForm({ body });
  await editorPage.submit();

  await expect(authenticatedPage).toHaveURL(articleUrl);
  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.body).toHaveText(body);
});

test('an empty article form is not published and shows the missing fields', async ({
  authenticatedPage,
  editorPage,
}) => {
  await editorPage.goto();

  await editorPage.submit();

  await expect(editorPage.errors().getByRole('listitem')).toHaveText([
    "title can't be blank",
    "description can't be blank",
    "body can't be blank",
  ]);
  await expect(authenticatedPage).toHaveURL('/editor');
});

test('an unknown article slug shows a blank page and no error', async ({
  page,
  articlePage,
  layout,
}) => {
  const slug = `no-such-article-${randomUUID()}`;
  // The page requests the article and its comments in parallel, and both are unknown. On the first 404
  // the app cancels the other request if it is still running, and a cancelled request never gets a
  // response event, so wait for whichever answers first.
  const articlePath = `/api/articles/${slug}`;
  const firstAnswer = page.waitForResponse((response) =>
    [articlePath, `${articlePath}/comments`].includes(new URL(response.url()).pathname),
  );

  await articlePage.goto(slug);

  expect((await firstAnswer).status()).toBe(404);
  // Known bug K3: the 404 body has no `errors` field the page can read, so the page renders an
  // empty error list and nothing else. This asserts what a user sees today; when the app shows a
  // not-found message this test fails, which is the signal to update it.
  // The empty list appears only once the app has handled the 404, so the checks below are final.
  await expect(articlePage.errors()).toHaveCount(1);
  await expect(articlePage.errors().getByRole('listitem')).toHaveCount(0);
  await expect(layout.routedPage).toBeEmpty();
  await expect(articlePage.title).toHaveCount(0);
  await expect(layout.footer).toBeVisible();
});
