import { randomUUID } from 'node:crypto';
import { expect, test } from '../../src/fixtures';
import { seedArticle, uniqueNewArticle } from '../../src/data/articles';

test('headings, bold text, links and lists in an article body are rendered as HTML', async ({
  api,
  articlePage,
}) => {
  const id = randomUUID();
  const heading = `Heading ${id}`;
  const bold = `Bold ${id}`;
  const link = { text: `Link ${id}`, href: `https://example.test/${id}` };
  const items = [`First item ${id}`, `Second item ${id}`];
  // A level-2 heading, so the page's own level-1 title stays the only one.
  const body = [
    `## ${heading}`,
    `Some **${bold}** text and a [${link.text}](${link.href}).`,
    items.map((item) => `- ${item}`).join('\n'),
  ].join('\n\n');
  const { slug, title } = await seedArticle(api.articles, { ...uniqueNewArticle(), body });

  await articlePage.goto(slug);

  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.body.getByRole('heading', { level: 2 })).toHaveText(heading);
  await expect(articlePage.body.locator('strong')).toHaveText(bold);
  await expect(articlePage.body.getByRole('link', { name: link.text })).toHaveAttribute(
    'href',
    link.href,
  );
  // The article has no tags, so the only list items in the content are the body's.
  await expect(articlePage.body.getByRole('listitem')).toHaveText(items);
  await expect(articlePage.body).not.toContainText('**');
  await expect(articlePage.body).not.toContainText('##');
});

test('script tags and event-handler attributes in an article body are not executed', async ({
  page,
  api,
  articlePage,
}) => {
  const safeText = `Safe text ${randomUUID()}`;
  const body = [
    safeText,
    '<script>window.__xssScript = true;</script>',
    // The image does not exist, so its error handler would run if it were kept.
    `<img src="/missing-${randomUUID()}.png" onerror="window.__xssImage = true">`,
  ].join('\n\n');
  const { slug, title } = await seedArticle(api.articles, { ...uniqueNewArticle(), body });

  await articlePage.goto(slug);

  await expect(articlePage.title).toHaveText(title);
  await expect(articlePage.body.getByText(safeText)).toBeVisible();
  await expect(articlePage.body.locator('script')).toHaveCount(0);
  await expect(articlePage.body.locator('[onerror]')).toHaveCount(0);
  // Wait until the browser has tried to load the image, so a kept handler would have run.
  const image = articlePage.body.locator('img');
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete)).toBe(true);
  const flags = await page.evaluate(() => {
    const w = window as unknown as { __xssScript?: boolean; __xssImage?: boolean };
    return [w.__xssScript, w.__xssImage];
  });
  expect(flags).toEqual([undefined, undefined]);
});
