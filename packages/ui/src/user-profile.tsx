'use client';
import { suppliedPortrait } from './design-assets';
import { languageValue } from './localization-runtime';
import { useEffect, useState, type FormEvent } from 'react';
import { usersCopy } from './users-copy';
import {
  userApi,
  uploadImage,
  type AvatarValue,
  type Field,
  type FormDefinition,
  type Profile,
} from './users-client';
type Locale = string;
const imageCache = new Map<string, string>();
export function UserAvatar({
  avatar,
  name = '',
  size = 44,
}: {
  avatar?: AvatarValue | undefined;
  name?: string;
  size?: number;
}) {
  const [image, setImage] = useState('');
  useEffect(() => {
    setImage('');
    let active = true;
    if (avatar?.kind === 'upload') {
      const cached = imageCache.get(avatar.value);
      if (cached) setImage(cached);
      else
        void userApi<{ data_url: string }>('files/images/' + avatar.value)
          .then((result) => {
            imageCache.set(avatar.value, result.data_url);
            if (active) setImage(result.data_url);
          })
          .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [avatar?.kind, avatar?.value]);
  if (image)
    return <img className="user-avatar" width={size} height={size} src={image} alt={name} />;
  const number = Number(avatar?.kind === 'preset' ? avatar.value : '1');
  const index = Number.isInteger(number) && number >= 1 && number <= 16 ? number : 1;
  return (
    <img
      className="user-avatar"
      width={size}
      height={size}
      src={suppliedPortrait(index)}
      alt={name}
      loading="lazy"
    />
  );
}

export function userError(error: unknown, locale: Locale) {
  const key = error instanceof Error ? error.message : 'UNAVAILABLE';
  return (
    usersCopy[locale]!.errors[key as keyof typeof usersCopy.fa.errors] ??
    usersCopy[locale]!.errors.UNAVAILABLE
  );
}
function FieldInput({
  field,
  locale,
  value,
  onChange,
  onError,
}: {
  field: Field;
  locale: Locale;
  value: unknown;
  onChange: (v: unknown) => void;
  onError: (e: unknown) => void;
}) {
  const t = usersCopy[locale]!;
  const id = 'field-' + field.id;
  if (field.type === 'heading') return <h3>{languageValue(field.label, locale)}</h3>;
  const label = (
    <>
      {languageValue(field.label, locale)}
      {field.required && <span className="required"> *</span>}
    </>
  );
  if (field.type === 'radio' || field.type === 'multiselect')
    return (
      <fieldset className="user-field">
        <legend>{label}</legend>
        {field.options.map((option) => (
          <label className="choice" key={option.value}>
            <input
              type={field.type === 'radio' ? 'radio' : 'checkbox'}
              name={id}
              value={option.value}
              checked={
                field.type === 'radio'
                  ? value === option.value
                  : Array.isArray(value) && value.includes(option.value)
              }
              onChange={(e) =>
                onChange(
                  field.type === 'radio'
                    ? option.value
                    : e.target.checked
                      ? [...(Array.isArray(value) ? value : []), option.value]
                      : (Array.isArray(value) ? value : []).filter((v) => v !== option.value),
                )
              }
            />
            {languageValue(option.label, locale)}
          </label>
        ))}
        <small>{t[field.visibility]}</small>
      </fieldset>
    );
  return (
    <div className="user-field">
      <label htmlFor={id}>{label}</label>
      {field.type === 'textarea' ? (
        <textarea
          id={id}
          maxLength={4000}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.type === 'select' ? (
        <select id={id} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          <option value="">{t.choose}</option>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {languageValue(o.label, locale)}
            </option>
          ))}
        </select>
      ) : field.type === 'checkbox' ? (
        <input
          id={id}
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
      ) : field.type === 'image' ? (
        <>
          <input
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file)
                try {
                  onChange((await uploadImage(file, 'attachment')).id);
                } catch (err) {
                  onError(err);
                }
            }}
          />
          {!!value && (
            <UserAvatar
              avatar={{ kind: 'upload', value: String(value) }}
              name={languageValue(field.label, locale)}
              size={80}
            />
          )}
          <small>{t.imageHint}</small>
        </>
      ) : (
        <input
          id={id}
          type={
            field.type === 'phone'
              ? 'tel'
              : field.type === 'number'
                ? 'number'
                : field.type === 'email'
                  ? 'email'
                  : field.type === 'date'
                    ? 'date'
                    : field.type === 'url'
                      ? 'url'
                      : 'text'
          }
          min={field.min}
          max={field.max}
          maxLength={field.type === 'url' ? 500 : 300}
          value={String(value ?? '')}
          onChange={(e) =>
            onChange(
              field.type === 'number' && e.target.value !== ''
                ? Number(e.target.value)
                : e.target.value,
            )
          }
        />
      )}
      <small>{t[field.visibility]}</small>
    </div>
  );
}
export function DynamicProfileForm({
  definition,
  locale,
  answers,
  onChange,
  onError,
}: {
  definition: FormDefinition;
  locale: Locale;
  answers: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
  onError: (e: unknown) => void;
}) {
  const [section, setSection] = useState(0);
  const t = usersCopy[locale]!;
  const current = Math.min(section, definition.sections.length - 1);
  return (
    <div className="dynamic-profile">
      <nav className="form-sections" aria-label={languageValue(definition.title, locale)}>
        {definition.sections.map((s, i) => (
          <button
            type="button"
            key={s.id}
            className={i === current ? 'selected' : ''}
            aria-current={i === current ? 'step' : undefined}
            onClick={() => setSection(i)}
          >
            <span>{i + 1}</span>
            {languageValue(s.title, locale)}
          </button>
        ))}
      </nav>
      <section aria-label={languageValue(definition.sections[current]!.title, locale)}>
        <h3>{languageValue(definition.sections[current]!.title, locale)}</h3>
        {definition.sections[current]!.fields.filter(
          (f) => !f.showWhen || answers[f.showWhen.field] === f.showWhen.equals,
        ).map((field) => (
          <FieldInput
            key={field.id}
            field={field}
            locale={locale}
            value={answers[field.id]}
            onChange={(v) => onChange({ ...answers, [field.id]: v })}
            onError={onError}
          />
        ))}
      </section>
      {definition.layout === 'steps' && (
        <div className="user-actions">
          <button type="button" disabled={current === 0} onClick={() => setSection(current - 1)}>
            {t.previous}
          </button>
          <button
            type="button"
            disabled={current === definition.sections.length - 1}
            onClick={() => setSection(current + 1)}
          >
            {t.next}
          </button>
        </div>
      )}
    </div>
  );
}
export function ProfileEditor({
  locale,
  profile,
  onSaved,
  admin = false,
}: {
  locale: Locale;
  profile: Profile;
  onSaved: (p: Profile) => void;
  admin?: boolean;
}) {
  const t = usersCopy[locale]!;
  const [name, setName] = useState(profile.display_name),
    [avatar, setAvatar] = useState(profile.avatar),
    [answers, setAnswers] = useState(profile.answers),
    [consent, setConsent] = useState(false),
    [consentLoading, setConsentLoading] = useState(!admin),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!admin)
      void userApi<{ accepted: boolean }>('consents/profile')
        .then((v) => {
          setConsent(v.accepted);
          setConsentLoading(false);
        })
        .catch((e) => setError(userError(e, locale)));
  }, [admin, locale]);
  async function save(event: FormEvent, complete: boolean) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (!admin) {
        await userApi('consents/profile', 'POST', { version: 1, accepted: consent });
        if (complete && !consent) throw new Error('CONSENT_REQUIRED');
      }
      const result = await userApi<Profile>(
        admin ? 'profiles/admin/' + profile.public_id : 'profiles/me',
        'PUT',
        {
          display_name: name,
          avatar,
          answers,
          version: profile.form.version,
          revision: profile.revision,
          complete,
        },
      );
      onSaved(result);
      setNotice(t.saved);
    } catch (e) {
      setError(userError(e, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="user-card profile-editor" onSubmit={(e) => save(e, true)}>
      <h2>{t.editProfile}</h2>
      {error && (
        <p role="alert" className="user-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="user-success">
          {notice}
        </p>
      )}
      <div className="profile-identity">
        <UserAvatar avatar={avatar} name={name} size={96} />
        <div>
          <label htmlFor="display-name">{t.displayName}</label>
          <input
            id="display-name"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <small>
            {t.publicId}: <bdi>{profile.public_id}</bdi>
          </small>
        </div>
      </div>
      <fieldset className="avatar-choices">
        <legend>{t.presets}</legend>
        {Array.from({ length: 16 }, (_, i) => String(i + 1)).map((value) => (
          <button
            type="button"
            key={value}
            aria-label={`${t.avatar} ${value}`}
            aria-pressed={avatar.kind === 'preset' && avatar.value === value}
            onClick={() => setAvatar({ kind: 'preset', value })}
          >
            <UserAvatar avatar={{ kind: 'preset', value }} size={64} />
          </button>
        ))}
      </fieldset>
      {!admin && (
        <div className="user-field">
          <label htmlFor="avatar-upload">{t.upload}</label>
          <input
            id="avatar-upload"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              try {
                setAvatar({ kind: 'upload', value: (await uploadImage(file, 'avatar')).id });
              } catch (err) {
                setError(userError(err, locale));
              } finally {
                setBusy(false);
              }
            }}
          />
          <small>{t.imageHint}</small>
        </div>
      )}
      <DynamicProfileForm
        definition={profile.form.definition}
        locale={locale}
        answers={answers}
        onChange={setAnswers}
        onError={(e) => setError(userError(e, locale))}
      />
      {!admin && (
        <label className="choice consent-choice">
          <input
            type="checkbox"
            disabled={consentLoading}
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          {t.consent}
        </label>
      )}
      <div className="user-actions">
        <button className="primary" type="submit" disabled={busy || consentLoading}>
          {t.complete}
        </button>
        <button type="button" disabled={busy || consentLoading} onClick={(e) => save(e, false)}>
          {t.save}
        </button>
      </div>
    </form>
  );
}
