import { expect, test } from '../../src/fixtures';

test('the icon and font hosts are unreachable, so they cannot slow the tests down', async ({
  page,
  homePage,
}) => {
  const iconStylesheet = page.waitForEvent('requestfailed', (request) =>
    request.url().includes('//code.ionicframework.com/'),
  );
  const font = page.waitForEvent('requestfailed', (request) =>
    request.url().includes('//fonts.gstatic.com/'),
  );

  await homePage.goto();

  expect((await iconStylesheet).failure()?.errorText).toBe('net::ERR_NAME_NOT_RESOLVED');
  expect((await font).failure()?.errorText).toBe('net::ERR_NAME_NOT_RESOLVED');
});
