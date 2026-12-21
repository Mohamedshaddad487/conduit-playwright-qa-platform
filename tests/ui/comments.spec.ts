import { expect, test } from '../../src/fixtures';
import { uniqueNewArticle } from '../../src/data/articles';

test('a visitor who is not signed in sees no comment box on an article', async ({
  unauthenticatedPage,
  registerPage,
  editorPage,
  articlePage,
  settingsPage,
  header,
  newUser,
}) => {
  // Set up through the UI only: an author registers, publishes, and logs out.
  const article = uniqueNewArticle();
  await registerPage.goto();
  await registerPage.register(newUser);
  await expect(header.profileLink(newUser.username)).toBeVisible();
  await editorPage.goto();
  await editorPage.publish(article);
  await expect(articlePage.title).toHaveText(article.title);
  const articleUrl = unauthenticatedPage.url();
  await settingsPage.goto();
  await expect(settingsPage.username).toHaveValue(newUser.username);
  await settingsPage.logout();
  await expect(header.signInLink()).toBeVisible();

  await unauthenticatedPage.goto(articleUrl);

  await expect(articlePage.title).toHaveText(article.title);
  await expect(articlePage.signInToComment).toBeVisible();
  await expect(articlePage.commentBox).toBeHidden();
});
