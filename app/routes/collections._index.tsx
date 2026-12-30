import {Link} from 'react-router';
import type {Route} from './+types/collections._index';
import {BUY_BAG_PATH, pageTitle} from '~/config/site';

export const meta: Route.MetaFunction = () => {
  return [{title: pageTitle('Collections')}];
};

const ENTRIES = [
  {title: 'Home page', to: '/'},
  {title: 'Pickup service', to: '/collections/pickup-service'},
  {title: 'Buy a dumpster bag', to: BUY_BAG_PATH},
];

export default function Collections() {
  return (
    <div className="collections">
      <h1>Collections</h1>
      <div>
        <div className="collections-grid">
          {ENTRIES.map((entry) => (
            <Link
              className="collection-item"
              key={entry.to}
              to={entry.to}
              prefetch="intent"
            >
              <h5>{entry.title}</h5>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
