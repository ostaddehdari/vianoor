'use client';

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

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
  userApi,
  usersBase,
} from './users-client';

import {
  userError,
} from './user-profile';

type Props = {
  locale: string;
  role: string;
};

type Booking = {
  id: string;
  start_at: string;
  status: string;

  service?:
    | {
        title?: string;
        expert_name?: string;
      }
    | null;
};

type Question = {
  id: string;
  is_owner?: boolean;
  question?: string;
  answer?: string | null;
  created_at?: string;
};

type ActionState = {
  kind:
    | 'session'
    | 'question'
    | 'start';

  icon: IconName;

  title: string;

  href: string;

  /*
   * Explicit union keeps this compatible with
   * exactOptionalPropertyTypes.
   */
  detail:
    | string
    | undefined;
};

/*
 * WORK23_5_CP3_NEXT_BEST_ACTION
 *
 * Read-only contextual journey continuity.
 * Domain services remain authoritative.
 */
export function Dashboard23NextAction({
  locale,
  role,
}: Props) {
  const dashboard =
    dashboard22Copy[
      locale
    ]!;

  const table =
    dashboard22TableCopy[
      locale
    ]!;

  const [
    bookings,
    setBookings,
  ] =
    useState<Booking[]>(
      [],
    );

  const [
    questions,
    setQuestions,
  ] =
    useState<Question[]>(
      [],
    );

  const [
    ready,
    setReady,
  ] =
    useState(
      false,
    );

  /*
   * WORK23_5_CP4_FAILURE_STATE
   *
   * A partial failure must not block the user's service journey.
   * The successfully loaded source remains usable.
   */
  const [
    failure,
    setFailure,
  ] =
    useState(
      '',
    );

  useEffect(
    () => {
      if (
        role !==
        'account'
      ) {
        setReady(
          true,
        );

        return;
      }

      let alive =
        true;

      setReady(
        false,
      );

      setFailure(
        '',
      );

      void Promise.allSettled(
        [
          userApi<
            Booking[]
          >(
            'bookings/scheduled?' +
              new URLSearchParams({
                view:
                  'mine',

                period:
                  'all',
              }).toString(),
          ),

          userApi<
            Question[]
          >(
            'questions',
          ),
        ],
      ).then(
        (
          results,
        ) => {
          if (
            !alive
          ) {
            return;
          }

          const [
            bookingResult,
            questionResult,
          ] =
            results;

          if (
            bookingResult.status ===
            'fulfilled'
          ) {
            setBookings(
              bookingResult.value,
            );
          }

          if (
            questionResult.status ===
            'fulfilled'
          ) {
            setQuestions(
              questionResult.value,
            );
          }

          const rejected =
            results.find(
              (
                result,
              ) =>
                result.status ===
                'rejected',
            );

          if (
            rejected?.status ===
            'rejected'
          ) {
            setFailure(
              userError(
                rejected.reason,
                locale,
              ),
            );
          }

          setReady(
            true,
          );
        },
      );

      return () => {
        alive =
          false;
      };
    },
    [
      role,
      locale,
    ],
  );

  const next =
    useMemo<
      ActionState
    >(
      () => {
        const now =
          Date.now();

        const upcoming =
          bookings
            .filter(
              (
                booking,
              ) => {
                const starts =
                  Date.parse(
                    booking.start_at,
                  );

                const inactive =
                  [
                    'cancelled',
                    'canceled',
                    'completed',
                    'refunded',
                  ].includes(
                    booking.status.toLowerCase(),
                  );

                return (
                  Number.isFinite(
                    starts,
                  ) &&
                  starts >
                    now &&
                  !inactive
                );
              },
            )
            .sort(
              (
                a,
                b,
              ) =>
                Date.parse(
                  a.start_at,
                ) -
                Date.parse(
                  b.start_at,
                ),
            )[0];

        if (
          upcoming
        ) {
          return {
            kind:
              'session',

            icon:
              'video',

            title:
              dashboard.mySessions,

            href:
              `${usersBase}/${locale}/account/sessions?booking=${encodeURIComponent(
                upcoming.id,
              )}`,

            detail:
              upcoming.service?.expert_name ??
              upcoming.service?.title,
          };
        }

        const pendingQuestion =
          questions
            .filter(
              (
                question,
              ) =>
                question.is_owner !==
                  false &&
                !question.answer,
            )
            .sort(
              (
                a,
                b,
              ) => {
                const aTime =
                  Date.parse(
                    a.created_at ??
                      '1970-01-01',
                  );

                const bTime =
                  Date.parse(
                    b.created_at ??
                      '1970-01-01',
                  );

                return (
                  bTime -
                  aTime
                );
              },
            )[0];

        if (
          pendingQuestion
        ) {
          return {
            kind:
              'question',

            icon:
              'comments',

            title:
              dashboard.myQuestions,

            href:
              `${usersBase}/${locale}/questions?id=${encodeURIComponent(
                pendingQuestion.id,
              )}`,

            detail:
              pendingQuestion.question,
          };
        }

        return {
          kind:
            'start',

          icon:
            'calendar',

          title:
            table.newBooking,

          href:
            `${usersBase}/${locale}/consultation`,

          detail:
            undefined,
        };
      },
      [
        bookings,
        questions,
        locale,
        dashboard,
        table,
      ],
    );

  if (
    role !==
    'account'
  ) {
    return null;
  }

  if (
    !ready
  ) {
    return (
      <section
        className="dash23-next-action dash23-next-action-loading"
        aria-busy="true"
        aria-live="polite"
        aria-label={
          dashboard.quickActions
        }
      >
        <span
          className="dash23-next-action-skeleton dash23-next-action-skeleton-icon"
          aria-hidden="true"
        />

        <span
          className="dash23-next-action-skeleton dash23-next-action-skeleton-copy"
          aria-hidden="true"
        />

        <span
          className="dash23-next-action-skeleton dash23-next-action-skeleton-action"
          aria-hidden="true"
        />
      </section>
    );
  }

  return (
    <section
      className={
        `dash23-next-action dash23-next-action-${next.kind}`
      }
      data-next-best-action={
        next.kind
      }
      aria-label={
        dashboard.quickActions
      }
      aria-live="polite"
      aria-busy="false"
    >
      <span className="dash23-next-action-icon">
        <Icon
          name={
            next.icon
          }
          aria-hidden="true"
        />
      </span>

      <div className="dash23-next-action-copy">
        <span>
          {
            dashboard.quickActions
          }
        </span>

        <strong>
          {
            next.title
          }
        </strong>

        {next.detail && (
          <small>
            {
              next.detail
            }
          </small>
        )}

        {failure && (
          <small
            className="dash23-next-action-warning"
            role="status"
          >
            {
              failure
            }
          </small>
        )}
      </div>

      <a
        className="dash23-next-action-link"
        href={
          next.href
        }
      >
        <span>
          {
            next.title
          }
        </span>

        <Icon
          name="arrow"
          className="direction-icon"
          aria-hidden="true"
        />
      </a>
    </section>
  );
}
