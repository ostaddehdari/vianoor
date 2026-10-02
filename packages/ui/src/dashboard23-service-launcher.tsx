'use client';

import {
  Icon,
  type IconName,
} from './icons';

import {
  dashboard22Copy,
} from './dashboard22-copy';

import {
  dashboard22TableCopy,
} from './dashboard22-table-copy';

import {
  usersBase,
} from './users-client';

type Props = {
  locale: string;
  role: string;
};

type ServiceEntry = {
  key:
    | 'consultation'
    | 'instant'
    | 'questions'
    | 'events';

  icon: IconName;

  label: string;

  href: string;
};

/*
 * WORK23_5_CP4_MOBILE_ACCESSIBILITY
 *
 * Service links expose explicit accessible names while the visible
 * labels remain authoritative.
 */

/*
 * WORK23_5_CP2_SERVICE_LAUNCHER
 *
 * This is deliberately a thin navigation layer.
 * Service domain logic remains inside the authoritative
 * Stage23 public experiences.
 */
export function Dashboard23ServiceLauncher({
  locale,
  role,
}: Props) {
  if (
    role !==
    'account'
  ) {
    return null;
  }

  const dashboard =
    dashboard22Copy[
      locale
    ]!;

  const table =
    dashboard22TableCopy[
      locale
    ]!;

  const publicPath = (
    part: string,
  ) =>
    `${usersBase}/${locale}/${part}`;

  const entries:
    ServiceEntry[] = [
      {
        key:
          'consultation',

        icon:
          'video',

        label:
          table.newBooking,

        href:
          publicPath(
            'consultation',
          ),
      },

      {
        key:
          'instant',

        icon:
          'phone',

        label:
          dashboard.talkNow,

        href:
          publicPath(
            'instant',
          ),
      },

      {
        key:
          'questions',

        icon:
          'comments',

        label:
          table.newQuestion,

        href:
          publicPath(
            'questions',
          ),
      },

      {
        key:
          'events',

        icon:
          'calendar',

        label:
          dashboard.myEvents,

        href:
          publicPath(
            'events',
          ),
      },
    ];

  return (
    <section
      className="dash23-service-launcher"
      aria-labelledby="dash23-service-launcher-title"
    >
      <header className="dash23-service-launcher-heading">
        <div>
          <span className="dash23-service-launcher-kicker">
            {dashboard.myServices}
          </span>

          <h2 id="dash23-service-launcher-title">
            {dashboard.quickActions}
          </h2>
        </div>
      </header>

      <div className="dash23-service-launcher-grid">
        {entries.map(
          (
            entry,
          ) => (
            <a
              key={
                entry.key
              }
              className="dash23-service-launcher-card"
              href={
                entry.href
              }
              data-service-entry={
                entry.key
              }
              aria-label={
                entry.label
              }
            >
              <span className="dash23-service-launcher-icon">
                <Icon
                  name={
                    entry.icon
                  }
                  aria-hidden="true"
                />
              </span>

              <strong>
                {
                  entry.label
                }
              </strong>

              <Icon
                name="arrow"
                className="direction-icon"
                aria-hidden="true"
              />
            </a>
          ),
        )}
      </div>
    </section>
  );
}
