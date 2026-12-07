/*
 * The footer's support block: a heading, one short line, then GitHub Sponsors and Buy Coffee as
 * two equal buttons in the look of the site's ghost buttons. Both open in a new tab, which the
 * hidden text announces to screen readers. Side by side where the row is wide enough, stacked
 * otherwise, and a label never wraps. The data-support attributes mark the two links for the
 * checks.
 */
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { BUYCOFFEE_URL, GITHUB_SPONSORS_URL } from '../lib/support';
import { SupportIcon } from './SupportIcon';

export function SupportLinks() {
  const locale = useLocale();
  const newTab = ` ${t(locale, 'support.newTab')}`;
  return (
    <section className="footer-support" aria-labelledby="footer-support-title">
      <div>
        <h2 id="footer-support-title" className="footer-heading">
          {t(locale, 'support.blockTitle')}
        </h2>
        <p className="muted footer-support-pitch">{t(locale, 'support.pitch')}</p>
      </div>
      <ul className="support-links">
        <li>
          <a
            className="btn btn-ghost support-choice"
            href={GITHUB_SPONSORS_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-support="sponsors"
          >
            <SupportIcon name="github" />
            <span>GitHub Sponsors</span>
            <span className="support-heart">
              <SupportIcon name="heart" size={14} />
            </span>
            <span className="sr-only">{newTab}</span>
          </a>
        </li>
        <li>
          <a
            className="btn btn-ghost support-choice"
            href={BUYCOFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-support="coffee"
          >
            <SupportIcon name="cup" />
            <span>Buy Coffee</span>
            <span className="sr-only">{newTab}</span>
          </a>
        </li>
      </ul>
    </section>
  );
}
