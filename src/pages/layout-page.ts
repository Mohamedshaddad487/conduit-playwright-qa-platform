import type { Locator, Page } from '@playwright/test';

/** The app shell around every page: the routed page and the footer. Locators only; assertions stay in the tests. */
export class LayoutPage {
  readonly footer: Locator;
  /** The footer's link to the RealWorld project, inside the attribution text. */
  readonly footerAttributionLink: Locator;
  /** The logo in the footer, a link to the home page. */
  readonly footerLogoLink: Locator;
  /**
   * The page the router shows between the header and the footer; it matches nothing when the
   * route shows no page.
   */
  readonly routedPage: Locator;

  constructor(page: Page) {
    this.footer = page.getByRole('contentinfo');
    this.footerAttributionLink = this.footer.getByRole('link', { name: 'RealWorld OSS Project' });
    this.footerLogoLink = this.footer.getByRole('link', { name: 'Conduit' });
    // CSS last resort: Angular inserts the routed page right after <router-outlet>, which has no role.
    this.routedPage = page.locator('router-outlet + :not(app-layout-footer)');
  }
}
