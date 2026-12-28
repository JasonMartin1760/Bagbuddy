import {Link} from 'react-router';
import type {Route} from './+types/pages.contact';
import {BOOK_PICKUP_PATH, SITE, pageTitle, phoneHref} from '~/config/site';

export const meta: Route.MetaFunction = () => {
  return [
    {title: pageTitle('Contact')},
    {
      name: 'description',
      content: `Call, text, or email ${SITE.name} in Colorado Springs, CO.`,
    },
  ];
};

/**
 * Contact page (/pages/contact). The Shopify "Contact" page has an empty
 * body, so the content is built here instead of in Shopify.
 */
export default function ContactPage() {
  const tel = SITE.phone ? phoneHref(SITE.phone) : null;
  const sms = tel ? `sms:${tel.replace('tel:', '')}` : null;

  return (
    <div className="bb-page bb-contact-page">
      <section className="bb-page__hero">
        <div className="bb-container">
          <h1>Contact us</h1>
          <p className="bb-lead">
            Questions about a dumpster bag or a pickup? Call, text, or email us.
          </p>
        </div>
      </section>

      <section className="bb-section">
        <div className="bb-container bb-book">
          <div className="bb-card bb-contact-page__card">
            <ul className="bb-contact-page__list">
              {tel ? (
                <li>
                  <span className="bb-contact-page__label">Call</span>
                  <a href={tel}>{SITE.phone}</a>
                </li>
              ) : null}
              {sms ? (
                <li>
                  <span className="bb-contact-page__label">Text</span>
                  <a href={sms}>{SITE.phone}</a>
                </li>
              ) : null}
              <li>
                <span className="bb-contact-page__label">Email</span>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </li>
              <li>
                <span className="bb-contact-page__label">Service area</span>
                <span>Colorado Springs, CO and surrounding areas</span>
              </li>
            </ul>
            <p className="bb-contact-page__promise">{SITE.pickupPromise}</p>
            <Link
              className="bb-btn bb-btn--yellow bb-btn--lg"
              to={BOOK_PICKUP_PATH}
            >
              Schedule Bag Pickup
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
