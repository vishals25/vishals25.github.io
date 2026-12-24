import { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon, CheckIcon } from './Icons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMPTY = { name: '', email: '', message: '' };
const MIN_MESSAGE = 10;
const MAX_MESSAGE = 1500;
const ANNOUNCE_AT = [100, 50, 20, 10, 0]; // characters left that are worth saying aloud

function validate({ name, email, message }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Please enter your name.';
  if (!email.trim()) errors.email = 'Please enter your email address.';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'That email address doesn’t look right.';
  if (message.trim().length < MIN_MESSAGE) {
    errors.message = 'Please write at least a sentence (10 characters or more).';
  } else if (message.length > MAX_MESSAGE) {
    errors.message = 'Please keep it under ' + MAX_MESSAGE + ' characters.';
  }
  return errors;
}

/**
 * Posts JSON to a Formspree-compatible endpoint, and nowhere else. Rendered
 * only when profile.contactFormEndpoint is set.
 */
export default function ContactForm({ endpoint, email }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [touched, setTouched] = useState(false);
  const inFlight = useRef(false);
  const formRef = useRef(null);
  const doneRef = useRef(null);
  const refocus = useRef(false);

  const done = status === 'success';

  // Keyboard and screen-reader users land on the outcome, and back on the
  // first field when they start another message.
  useEffect(() => {
    if (done) doneRef.current?.focus();
    else if (refocus.current) {
      refocus.current = false;
      formRef.current?.elements.name?.focus();
    }
  }, [done]);

  const onChange = (e) => {
    const next = { ...values, [e.target.name]: e.target.value };
    setValues(next);
    if (touched) setErrors(validate(next));
    if (status === 'error') setStatus('idle');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return; // duplicate-submission guard

    setTouched(true);
    const found = validate(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      formRef.current?.elements[firstInvalid]?.focus();
      return;
    }

    // Honeypot: bots fill hidden fields; quietly pretend success
    if (formRef.current?.elements._gotcha?.value) {
      setStatus('success');
      return;
    }

    inFlight.current = true;
    setStatus('submitting');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          message: values.message.trim(),
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(String(res.status));
      setValues(EMPTY);
      setTouched(false);
      setStatus('success');
    } catch {
      setStatus('error');
    } finally {
      clearTimeout(timeout);
      inFlight.current = false;
    }
  };

  const sendAnother = () => {
    setValues(EMPTY);
    setTouched(false);
    setErrors({});
    refocus.current = true;
    setStatus('idle');
  };

  if (done) {
    return (
      <div className="form__done">
        <span className="form__done-seal" aria-hidden="true"><CheckIcon /></span>
        <div className="form__done-body" role="status">
          <p className="form__done-title" ref={doneRef} tabIndex={-1}>Message sent. Thank you!</p>
          <p>I&rsquo;ll reply to the email address you gave as soon as I can.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={sendAnother}>
          Send another message
        </button>
      </div>
    );
  }

  const submitting = status === 'submitting';
  const count = values.message.length;
  const left = MAX_MESSAGE - count;
  const describedBy = (name, extra) =>
    [errors[name] ? 'contact-' + name + '-error' : '', extra].filter(Boolean).join(' ') || undefined;
  const field = (name, extra) => ({
    id: 'contact-' + name,
    name,
    value: values[name],
    onChange,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': describedBy(name, extra),
  });
  const fieldClass = (name) =>
    'form__field' + (values[name] ? ' is-filled' : '') + (errors[name] ? ' is-invalid' : '');

  return (
    <form ref={formRef} className="form" onSubmit={onSubmit} noValidate aria-busy={submitting}>
      <div className="form__row">
        <div className={fieldClass('name')}>
          <div className="form__control">
            <input type="text" autoComplete="name" autoCapitalize="words" required {...field('name')} />
            <label htmlFor="contact-name">Name</label>
          </div>
          {errors.name && <p id="contact-name-error" className="form__error">{errors.name}</p>}
        </div>
        <div className={fieldClass('email')}>
          <div className="form__control">
            <input
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              {...field('email')}
            />
            <label htmlFor="contact-email">Email</label>
          </div>
          {errors.email && <p id="contact-email-error" className="form__error">{errors.email}</p>}
        </div>
      </div>

      <div className={fieldClass('message')}>
        <div className="form__control">
          <textarea rows="6" maxLength={MAX_MESSAGE} required {...field('message', 'contact-message-count')} />
          <label htmlFor="contact-message">Message</label>
        </div>
        <div className="form__meta">
          {errors.message
            ? <p id="contact-message-error" className="form__error">{errors.message}</p>
            : <span />}
          <p
            id="contact-message-count"
            className={'form__count' + (left <= 100 ? ' is-near' : '') + (left <= 0 ? ' is-full' : '')}
          >
            <span aria-hidden="true">
              <span className="form__count-now">{count}</span> / {MAX_MESSAGE}
            </span>
            <span className="sr-only">{count} of {MAX_MESSAGE} characters used</span>
          </p>
        </div>
        <span className="form__meter" aria-hidden="true">
          <span style={{ transform: 'scaleX(' + Math.min(1, count / MAX_MESSAGE).toFixed(3) + ')' }} />
        </span>
        <p className="sr-only" role="status">
          {ANNOUNCE_AT.includes(left) ? left + ' characters left' : ''}
        </p>
      </div>

      <div className="form__hp" aria-hidden="true">
        <label htmlFor="contact-gotcha">Leave this field empty</label>
        <input id="contact-gotcha" type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="form__actions">
        <button type="submit" className="btn btn-primary btn-lg form__submit" disabled={submitting}>
          {submitting && <span className="form__spinner" aria-hidden="true" />}
          {submitting ? 'Sending…' : 'Send message'}
          {!submitting && <ArrowRightIcon />}
        </button>
        <p className="form__status" role="status">
          {submitting ? 'Sending your message…' : ''}
        </p>
      </div>

      {status === 'error' && (
        <p className="form__alert" role="alert">
          Something went wrong and your message wasn&rsquo;t sent. Please try again, or email me
          directly at <a className="link" href={'mailto:' + email}>{email}</a>.
        </p>
      )}
    </form>
  );
}
