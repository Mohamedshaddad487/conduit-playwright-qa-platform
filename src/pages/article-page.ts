import type { Locator, Page } from '@playwright/test';

/**
 * A single article view. Locators and actions only; assertions stay in the tests.
 * The app renders the article controls twice (in the banner and below the body); the locators
 * take the banner one.
 */
export class ArticlePage {
  readonly title: Locator;
  readonly body: Locator;
  readonly tags: Locator;
  readonly editLink: Locator;
  readonly deleteButton: Locator;
  /** The favorite toggle, whatever its state ("Favorite Article (0)" or "Unfavorite Article (1)"). */
  readonly favoriteButton: Locator;
  /** The same favorite toggle in the controls below the article body. */
  readonly favoriteButtonBelowBody: Locator;
  /** The Follow button for the author, shown to anyone but the author while not following. */
  readonly followButton: Locator;
  /** The Unfollow button, shown instead of Follow once the signed-in user follows the author. */
  readonly unfollowButton: Locator;
  readonly commentBox: Locator;
  /** The text shown instead of the comment box to a visitor who is not signed in. */
  readonly signInToComment: Locator;
  /** The text of every comment card, in the order the page shows them. */
  readonly commentTexts: Locator;
  /** The delete (trash) icons of all comments; shown only on the signed-in user's own comments. */
  readonly commentDeleteIcons: Locator;
  private readonly postCommentButton: Locator;

  // Control names start with an icon-font glyph, so they are matched by their ending.
  constructor(private readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    // CSS last resort: the rendered markdown has no role or label of its own.
    this.body = page.locator('.article-content');
    // CSS last resort: the tag pills share the article content with the rendered markdown.
    this.tags = page.locator('.article-content .tag-list li');
    this.editLink = page.getByRole('link', { name: /Edit Article$/ }).first();
    this.deleteButton = page.getByRole('button', { name: /Delete Article$/ }).first();
    this.favoriteButton = page
      .getByRole('button', { name: /(Favorite|Unfavorite) Article/ })
      .first();
    this.favoriteButtonBelowBody = page
      .getByRole('button', { name: /(Favorite|Unfavorite) Article/ })
      .last();
    // Case-sensitive: "Follow " never matches "Unfollow ".
    this.followButton = page.getByRole('button', { name: /Follow / }).first();
    this.unfollowButton = page.getByRole('button', { name: /Unfollow / }).first();
    this.commentBox = page.getByPlaceholder('Write a comment...');
    this.signInToComment = page.getByText('to add comments on this article');
    // CSS last resort: comment cards have no role or label; the comment form is a card too.
    this.commentTexts = page.locator('.card .card-text');
    this.commentDeleteIcons = page.locator('.card .mod-options i');
    this.postCommentButton = page.getByRole('button', { name: 'Post Comment' });
  }

  /** The author's name link in the article banner; it opens the author's profile. */
  authorLink(username: string): Locator {
    return this.page.getByRole('link', { name: username, exact: true }).first();
  }

  /**
   * The error lists above the article, for example when it fails to load; an error is one list item.
   */
  errors(): Locator {
    // The only lists without links: the nav bar lists hold links.
    return this.page.getByRole('list').filter({ hasNot: this.page.getByRole('link') });
  }

  /** The validation errors of the comment form, for example "body can't be blank". */
  commentErrors(): Locator {
    // CSS last resort: the error list has no role or label, and the tag list is a list too.
    return this.page.locator('.error-messages li');
  }

  /** The delete (trash) icon of one comment, found by the comment's exact text. */
  commentDeleteIcon(body: string): Locator {
    // CSS last resort: the trash icon is a bare <i> with no role or label.
    return this.comment(body).locator('.mod-options i');
  }

  async goto(slug: string): Promise<void> {
    await this.page.goto(`/article/${encodeURIComponent(slug)}`);
  }

  async postComment(body: string): Promise<void> {
    await this.commentBox.fill(body);
    await this.postCommentButton.click();
  }

  /** A posted comment, found by its exact text. */
  comment(body: string): Locator {
    // CSS last resort: a comment card has no role or label of its own.
    return this.page.locator('.card').filter({ has: this.page.getByText(body, { exact: true }) });
  }

  /** Deletes a comment through its trash icon, shown only on the signed-in user's own comments. */
  async deleteComment(body: string): Promise<void> {
    await this.commentDeleteIcon(body).click();
  }
}
