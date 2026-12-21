import { randomUUID } from 'node:crypto';
import { uniqueNewArticle, uniqueTag } from '../../src/data/articles';
import { expect, test } from '../../src/fixtures';

test('an empty or whitespace-only tag is not added', async ({ authenticatedPage, editorPage }) => {
  const tag = uniqueTag();
  await editorPage.goto();
  await expect(authenticatedPage).toHaveURL('/editor');

  await editorPage.addTag('');
  await editorPage.addTag('   ');
  // A real tag added afterwards proves the earlier Enters were handled: it must be the only pill.
  await editorPage.addTag(tag);

  await expect(editorPage.tagPills).toHaveCount(1);
  await expect(editorPage.tagPill(tag)).toBeVisible();
});

test('a tag cannot be added twice', async ({ authenticatedPage, editorPage }) => {
  const tag = uniqueTag();
  const otherTag = uniqueTag();
  await editorPage.goto();
  await expect(authenticatedPage).toHaveURL('/editor');

  // An exact duplicate only: the check is case-sensitive (known quirk K6), which is not asserted.
  await editorPage.addTag(tag);
  await editorPage.addTag(tag);
  await editorPage.addTag(otherTag);

  await expect(editorPage.tagPills).toHaveCount(2);
  await expect(editorPage.tagPill(tag)).toHaveCount(1);
  await expect(editorPage.tagPill(otherTag)).toHaveCount(1);
});

test('Enter in the tag field adds a pill, clears the field and does not submit the form', async ({
  authenticatedPage,
  editorPage,
}) => {
  const tag = uniqueTag();
  await editorPage.goto();
  await expect(authenticatedPage).toHaveURL('/editor');
  const createRequests: string[] = [];
  authenticatedPage.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/articles') {
      createRequests.push(request.url());
    }
  });

  await editorPage.addTag(tag);

  await expect(editorPage.tagPill(tag)).toBeVisible();
  await expect(editorPage.tagInput).toHaveValue('');
  await expect(authenticatedPage).toHaveURL('/editor');
  // A real submit of the empty form ends in "can't be blank" errors. Once they are shown, any
  // create request sent by the Enter above would have been seen too, so exactly one was sent.
  await editorPage.submit();
  await expect(editorPage.errors().getByRole('listitem').first()).toBeVisible();
  expect(createRequests).toHaveLength(1);
});

test('a tag removed with its remove icon is not published with the article', async ({
  authenticatedPage,
  editorPage,
  articlePage,
}) => {
  const kept = uniqueTag();
  const removed = uniqueTag();
  const article = { ...uniqueNewArticle(), tagList: [kept, removed] };
  await editorPage.goto();
  await editorPage.fillForm(article);
  await expect(editorPage.tagPills).toHaveCount(2);

  await editorPage.removeTag(removed);
  await expect(editorPage.tagPill(removed)).toBeHidden();
  await editorPage.submit();

  await expect(authenticatedPage).toHaveURL(/\/article\//);
  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.tags).toHaveText([kept]);
});

test('a tag typed but not confirmed with Enter is still published with the article', async ({
  authenticatedPage,
  editorPage,
  articlePage,
}) => {
  const tag = uniqueTag();
  const article = uniqueNewArticle();
  await editorPage.goto();
  await editorPage.fillForm(article);

  await editorPage.tagInput.fill(tag);
  await expect(editorPage.tagPills).toHaveCount(0);
  await editorPage.submit();

  await expect(authenticatedPage).toHaveURL(/\/article\//);
  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.tags).toHaveText([tag]);
});

test('an unknown slug in the editor shows an empty form and no error', async ({
  authenticatedPage,
  editorPage,
}) => {
  const slug = `no-such-article-${randomUUID()}`;
  const articleLoaded = authenticatedPage.waitForResponse(
    (response) => new URL(response.url()).pathname === `/api/articles/${slug}`,
  );

  // The failed load ends as an uncaught error, after which the app changes nothing more.
  const loadFailed = authenticatedPage.waitForEvent('pageerror');

  await editorPage.goto(slug);

  expect((await articleLoaded).status()).toBe(404);
  await loadFailed;
  // Known bug K4: the 404 is not shown, so the editor of an unknown article looks like a new one.
  // This asserts what a user sees today; when the app shows an error this test fails, which is the
  // signal to update it.
  await expect(authenticatedPage).toHaveURL(`/editor/${slug}`);
  await expect(editorPage.title).toHaveValue('');
  await expect(editorPage.description).toHaveValue('');
  await expect(editorPage.body).toHaveValue('');
  await expect(editorPage.tagPills).toHaveCount(0);
  // The empty tag list is a list without links too, so count error items, not lists.
  await expect(editorPage.errors().getByRole('listitem')).toHaveCount(0);
});
