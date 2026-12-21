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
