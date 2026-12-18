import { t, type Locale } from '../lib/i18n';
import type { Message } from '../lib/types';

interface Props {
  messages: Message[];
  locale: Locale;
}

export function Disruptions({ messages, locale }: Props) {
  if (messages.length === 0) return null;

  return (
    <section className="panel disruptions" aria-labelledby="disruptions-heading">
      <h2 id="disruptions-heading">{t(locale, 'disruptionsHeading')}</h2>
      <ul>
        {messages.map((message) => (
          <li key={`${message.title}|${message.text}`}>
            <strong>{message.title || t(locale, 'noticeFallback')}</strong>
            <p>{message.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
