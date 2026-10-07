'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './icons';
import { ArtworkIcon, designAsset, suppliedPortrait } from './design-assets';
import { redesignCopy } from './redesign-copy';
import { userApi } from './users-client';
import { ExpertAssetImage } from './scholars';
import { languageValue } from './localization-runtime';
import type { Locale } from './messages';
import {
  portraitForExpert,
  seededEvents,
  seededExperts,
} from './seeded-public-data';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const href = (locale: string, path = '') => `${base}/${locale}${path ? '/' + path : ''}`;
const preview = process.env.NEXT_PUBLIC_DESIGN_PREVIEW === '1';
type Session = {
  id: string;
  title: string;
  description: string;
  language: string;
  starts_at: string;
  status: string;
  presenter_code: string;
};
type Presenter = {
  public_id: string;
  slug?: string;
  display_name?: string;
  title?: string;
  short_bio?: string;
  image_id?: string | null;
};
type Taxon = { id: string; kind: string; active: boolean; label: { en: string; fa?: string } };
type Language = { code: string; native_name: string | null; name_en: string };
const normalized = (text: string) =>
  text.normalize('NFKC').replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLocaleLowerCase();

export function HomeExperience({ locale }: { locale: Locale }) {
  const t = redesignCopy[locale]!;
  const [sessions, setSessions] = useState<Session[]>([]);
  const [presenters, setPresenters] = useState<Presenter[]>([]);
  const [taxons, setTaxons] = useState<Taxon[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(!preview);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const expertsRail = useRef<HTMLDivElement>(null);
  // Hydration stays deterministic; viewer-local dates are evaluated after mount.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);
  useEffect(() => {
    if (preview) return;
    let active = true;
    setLoading(true);
    setError(false);
    void Promise.allSettled([
      userApi<Session[]>(
        'events/public?' + new URLSearchParams({ language: locale, limit: '50' }),
      ),
      userApi<Taxon[]>('taxonomy'),
      userApi<Language[]>('languages'),
      userApi<Presenter[]>('experts/public?' + new URLSearchParams({ language: locale })),
    ]).then((results) => {
      if (!active) return;
      if (
        results[0].status === 'fulfilled' &&
        Array.isArray(results[0].value) &&
        results[0].value.length
      )
        setSessions(results[0].value);
      else setSessions(seededEvents(locale));
      if (results[1].status === 'fulfilled' && Array.isArray(results[1].value))
        setTaxons(results[1].value);
      if (results[2].status === 'fulfilled' && Array.isArray(results[2].value))
        setLanguages(results[2].value);
      if (
        results[3].status === 'fulfilled' &&
        Array.isArray(results[3].value) &&
        results[3].value.length
      )
        setPresenters(results[3].value);
      else
        setPresenters(
          seededExperts(locale).map((expert) => ({
            public_id: expert.code,
            slug: expert.slug,
            ...expert.profile,
          })),
        );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [attempt, locale]);
  const sampleSessions: Session[] = t.sampleTitles.map((title, i) => ({
    id: `design-${i}`,
    title,
    description: '',
    language: ['fa', 'ar', 'en'][i]!,
    starts_at: '2026-10-08T14:30:00Z',
    status: i === 0 ? 'LIVE' : 'SCHEDULED',
    presenter_code: t.sampleNames[i]!,
  }));
  const topics = taxons.filter(
    (item) => item.active && ['specialty', 'category'].includes(item.kind),
  );
  const source = preview ? sampleSessions : sessions;
  const filtered = useMemo(() => {
    const topicLabel = taxons.find((item) => item.id === topic)?.label;
    return source.filter((item) => {
      const haystack = normalized(`${item.title} ${item.description} ${item.presenter_code}`);
      if (query && !haystack.includes(normalized(query.trim()))) return false;
      if (topicLabel && !haystack.includes(normalized(languageValue(topicLabel, locale))))
        return false;
      if (language && item.language !== language) return false;
      if (status && (status === 'LIVE' ? item.status !== 'LIVE' : item.status === 'LIVE'))
        return false;
      if (date && now) {
        const starts = new Date(item.starts_at);
        if (date === 'today' && starts.toDateString() !== now.toDateString()) return false;
        if (date === 'week' && (starts < now || starts.getTime() > now.getTime() + 7 * 86400000))
          return false;
      }
      return true;
    });
  }, [source, taxons, topic, query, language, status, date, now, locale]);
  const reset = () => {
    setQuery('');
    setTopic('');
    setLanguage('');
    setStatus('');
    setDate('');
  };
  const spoken = languages.length
    ? languages
    : Array.from(new Set(source.map((item) => item.language))).map((code) => ({
        code,
        name_en: code,
        native_name: null,
      }));
  const formatDate = (value: string) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
      parsed,
    );
  };
  const serviceCards = [
    {
      title: t.consultation,
      text: t.consultationText,
      action: t.consultationCta,
      path: 'consultation',
      icon: 10,
    },
    {
      title: t.questions,
      text: t.questionsText,
      action: t.questionsCta,
      path: 'questions',
      icon: 15,
    },
    { title: t.library, text: t.libraryText, action: t.libraryCta, path: 'library', icon: 17 },
  ];
  const featuredExperts: Presenter[] = presenters.length
    ? presenters.slice(0, 12)
    : seededExperts(locale).map((expert) => ({
        public_id: expert.code,
        slug: expert.slug,
        ...expert.profile,
      }));
  const moveExperts = (direction: number) => {
    expertsRail.current?.scrollBy({
      left: direction * (locale === 'fa' ? -360 : 360),
      behavior: 'smooth',
    });
  };
  return (
    <div className="v24-home" data-design-preview={preview || undefined}>
      {preview && <p className="v24-preview-note">{t.sampleLabel}</p>}
      <section className="v24-hero v24-wrap" aria-labelledby="v24-hero-title">
        <div className="v24-hero-copy">
          <span className="v24-eyebrow">{t.eyebrow}</span>
          <h1 id="v24-hero-title">{t.title}</h1>
          <p>{t.intro}</p>
          <div className="v24-hero-actions">
            <a className="button v24-gold" href={href(locale, 'account/events')}>
              <ArtworkIcon number={25} />
              {t.hostSession}
            </a>
            <a className="button secondary" href="#v24-sessions">
              <Icon name="play" />
              {t.liveSessions}
            </a>
          </div>
        </div>
        <div className="v24-hero-art">
          <img
            src={designAsset('images/hero.webp')}
            width={1448}
            height={1086}
            alt=""
            fetchPriority="high"
          />
        </div>
        <div className="v24-hero-quote">
          <span aria-hidden="true">✦</span>
          {t.quote}
          <span aria-hidden="true">✦</span>
        </div>
      </section>

      <section className="v24-search v24-wrap" aria-label={t.searchButton}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById('v24-sessions')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <label className="v24-query">
            <Icon name="search" />
            <span className="sr-only">{t.search}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
            />
          </label>
          <div className="v24-filters">
            <label>
              <ArtworkIcon number={23} />
              <span>
                {t.topic}
                <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                  <option value="">{t.allTopics}</option>
                  {topics.map((item) => (
                    <option key={item.id} value={item.id}>
                      {languageValue(item.label, locale)}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label>
              <ArtworkIcon number={22} />
              <span>
                {t.language}
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="">{t.allLanguages}</option>
                  {spoken.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.native_name ?? item.name_en}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label>
              <ArtworkIcon number={73} />
              <span>
                {t.format}
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">{t.allFormats}</option>
                  <option value="LIVE">{t.live}</option>
                  <option value="SCHEDULED">{t.upcoming}</option>
                </select>
              </span>
            </label>
            <label>
              <ArtworkIcon number={3} />
              <span>
                {t.date}
                <select value={date} onChange={(e) => setDate(e.target.value)}>
                  <option value="">{t.allDates}</option>
                  <option value="today">{t.today}</option>
                  <option value="week">{t.week}</option>
                </select>
              </span>
            </label>
            <button className="button v24-search-button" type="submit">
              <Icon name="search" />
              {t.searchButton}
            </button>
          </div>
        </form>
      </section>

      <section
        className="v24-wrap v24-section v24-experts"
        aria-labelledby="v24-experts-title"
      >
        <div className="v24-section-head">
          <div>
            <h2 id="v24-experts-title">
              <ArtworkIcon number={10} />
              {t.expertsTitle}
            </h2>
            <p>{t.expertsSubtitle}</p>
          </div>
          <div className="v24-experts-actions">
            <button
              type="button"
              onClick={() => moveExperts(-1)}
              aria-label={t.previousExperts}
            >
              <Icon name="arrow" className="direction-icon v24-arrow-back" />
            </button>
            <button type="button" onClick={() => moveExperts(1)} aria-label={t.nextExperts}>
              <Icon name="arrow" className="direction-icon" />
            </button>
            <a href={href(locale, 'experts')}>
              {t.allExperts}
              <Icon name="arrow" className="direction-icon" />
            </a>
          </div>
        </div>
        <div className="v24-experts-rail" ref={expertsRail}>
          {featuredExperts.map((expert, index) => (
            <a
              className="v24-expert-card"
              href={href(locale, expert.slug ? `experts/${expert.slug}` : 'experts')}
              key={expert.public_id}
            >
              <span className="v24-expert-photo">
                {expert.image_id ? (
                  <ExpertAssetImage id={expert.image_id} alt={expert.display_name ?? ''} />
                ) : portraitForExpert(expert.public_id) ? (
                  <img
                    src={suppliedPortrait(portraitForExpert(expert.public_id)!)}
                    width={320}
                    height={360}
                    alt={expert.display_name ?? ''}
                    loading="lazy"
                  />
                ) : (
                  <span className="v24-expert-initials" aria-hidden="true">
                    {(expert.display_name ?? t.featuredExpert).trim().slice(0, 1)}
                  </span>
                )}
                <i aria-hidden="true">✓</i>
              </span>
              <span className="v24-expert-copy">
                <strong>{expert.display_name ?? t.featuredExpert}</strong>
                <small>{expert.title ?? t.expertRoles[index % t.expertRoles.length]}</small>
                <p>{expert.short_bio || t.expertFallbackBio}</p>
                <b>
                  {t.viewProfile}
                  <Icon name="arrow" className="direction-icon" />
                </b>
              </span>
            </a>
          ))}
        </div>
        <a className="button secondary v24-all-experts" href={href(locale, 'experts')}>
          {t.allExperts}
          <Icon name="arrow" className="direction-icon" />
        </a>
      </section>

      <section
        className="v24-wrap v24-section"
        id="v24-sessions"
        aria-labelledby="v24-sessions-title"
      >
        <div className="v24-section-head">
          <div>
            <h2 id="v24-sessions-title">
              <ArtworkIcon number={47} />
              {t.sessionsTitle}
            </h2>
            <p>{t.sessionsSubtitle}</p>
          </div>
          <a href={href(locale, 'events')}>
            {t.viewAll}
            <Icon name="arrow" className="direction-icon" />
          </a>
        </div>
        <div aria-live="polite" aria-busy={loading}>
          {loading ? (
            <div className="v24-empty">{t.loading}</div>
          ) : error ? (
            <div className="v24-empty">
              <ArtworkIcon number={15} />
              <p>{t.unavailable}</p>
              <button className="button secondary" onClick={() => setAttempt(attempt + 1)}>
                {t.retry}
              </button>
            </div>
          ) : !filtered.length ? (
            <div className="v24-empty">
              <ArtworkIcon number={3} />
              <h3>{t.noSessions}</h3>
              <p>{t.noSessionsText}</p>
              <button className="button secondary" onClick={reset}>
                {t.reset}
              </button>
            </div>
          ) : (
            <div className="v24-session-grid">
              {filtered.slice(0, 3).map((item) => (
                <article key={item.id} className="v24-session">
                  <div className="v24-session-top">
                    <div className="v24-session-photo">
                      {preview ? (
                        <img
                          src={designAsset(
                            `images/${['expert-black', 'expert-woman', 'expert-white'][Number(item.id.replace('design-', ''))]}.webp`,
                          )}
                          width={200}
                          height={250}
                          alt=""
                          loading="lazy"
                        />
                      ) : presenters.find((p) => p.public_id === item.presenter_code)?.image_id ? (
                          <ExpertAssetImage
                            id={
                              presenters.find((p) => p.public_id === item.presenter_code)
                                ?.image_id ?? null
                            }
                            alt={
                              presenters.find((p) => p.public_id === item.presenter_code)
                                ?.display_name ?? ''
                            }
                          />
                      ) : portraitForExpert(item.presenter_code) ? (
                        <img
                          src={suppliedPortrait(portraitForExpert(item.presenter_code)!)}
                          width={200}
                          height={250}
                          alt={
                            presenters.find((p) => p.public_id === item.presenter_code)
                              ?.display_name ?? ''
                          }
                          loading="lazy"
                        />
                      ) : (
                        <ArtworkIcon number={47} />
                      )}
                    </div>
                    <div className="v24-session-intro">
                      <div className="v24-badges">
                        <span className={item.status === 'LIVE' ? 'live' : 'soon'}>
                          {item.status === 'LIVE' && <i />}
                          {item.status === 'LIVE' ? t.live : t.upcoming}
                        </span>
                        <span>
                          {preview
                            ? t.sampleLanguages[Number(item.id.replace('design-', ''))]
                            : item.language}
                        </span>
                      </div>
                      <h3>{item.title}</h3>
                      <p>
                        <span>{t.presenter}: </span>
                        <bdi>
                          {presenters.find((p) => p.public_id === item.presenter_code)
                            ?.display_name ?? (preview ? item.presenter_code : t.presenter)}
                        </bdi>
                      </p>
                    </div>
                  </div>
                  <div className="v24-session-meta">
                    <span>
                      <Icon name="calendar" />
                      {formatDate(item.starts_at)}
                    </span>
                    <span>
                      <Icon name="globe" />
                      {t.online}
                    </span>
                  </div>
                  <a
                    className="button"
                    href={href(
                      locale,
                      preview ? 'events' : `events?id=${encodeURIComponent(item.id)}`,
                    )}
                  >
                    <ArtworkIcon number={7} />
                    {t.join}
                  </a>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        className="v24-wrap v24-section"
        id="v24-services"
        aria-labelledby="v24-services-title"
      >
        <div className="v24-section-head">
          <div>
            <h2 id="v24-services-title">
              <ArtworkIcon number={47} />
              {t.servicesTitle}
            </h2>
            <p>{t.servicesSubtitle}</p>
          </div>
        </div>
        <div className="v24-service-grid">
          {serviceCards.map((item) => (
            <a className="v24-service" href={href(locale, item.path)} key={item.path}>
              <span className="v24-service-icon">
                <ArtworkIcon number={item.icon} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <span className="v24-service-action">
                {item.action}
                <span>
                  <Icon name="arrow" className="direction-icon" />
                </span>
              </span>
            </a>
          ))}
        </div>
        <a className="v24-instant" href={href(locale, 'instant')}>
          <ArtworkIcon number={85} />
          <span>
            <strong>{t.instant}</strong>
            <small>{t.instantText}</small>
          </span>
          <span>
            {t.instantCta}
            <Icon name="arrow" className="direction-icon" />
          </span>
        </a>
      </section>

      <section className="v24-wrap v24-host-wrap" aria-labelledby="v24-host-title">
        <div className="v24-host">
          <div className="v24-host-art">
            <img
              src={designAsset('images/host.webp')}
              alt=""
              width={1672}
              height={941}
              loading="lazy"
            />
          </div>
          <div className="v24-host-copy">
            <h2 id="v24-host-title">{t.hostTitle}</h2>
            <p>{t.hostText}</p>
            <div>
              <a className="button" href={href(locale, 'account/events')}>
                <Icon name="user" />
                {t.hostCta}
              </a>
              <a className="button secondary" href={href(locale, 'events')}>
                {t.hostMore}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="v24-wrap v24-community" aria-labelledby="v24-community-title">
        <div>
          <h2 id="v24-community-title">{t.communityTitle}</h2>
          <p>{t.communityText}</p>
        </div>
        <div className="v24-portraits" aria-label={t.portraits}>
          {Array.from({ length: 16 }, (_, i) => (
            <img
              key={i}
              src={suppliedPortrait(i + 1)}
              width={64}
              height={64}
              alt=""
              loading="lazy"
            />
          ))}
        </div>
      </section>
      <div className="v24-wrap v24-features">
        {t.features.map((feature, i) => (
          <div key={feature}>
            <ArtworkIcon number={[22, 9, 10, 7][i]!} />
            <strong>{feature}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
