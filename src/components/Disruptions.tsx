import type { Message } from '../lib/types';

interface Props {
  messages: Message[];
}

export function Disruptions({ messages }: Props) {
  if (messages.length === 0) return null;

  return (
    <section className="panel disruptions" aria-labelledby="disruptions-heading">
      <h2 id="disruptions-heading">Störungen</h2>
      <ul>
        {messages.map((message) => (
          <li key={`${message.title}|${message.text}`}>
            <strong>{message.title || 'Meldung'}</strong>
            <p>{message.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
