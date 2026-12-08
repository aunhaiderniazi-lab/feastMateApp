import React, { useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../api';

const OPENING = "Hi. Ask me about the menu, prices, or how ordering works.";

export default function Chat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ from: 'bot', text: OPENING }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroller = useRef(null);

  useEffect(() => {
    if (scroller.current) {
      scroller.current.scrollTop = scroller.current.scrollHeight;
    }
  }, [messages, open]);

  const send = async (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    setMessages((prev) => [...prev, { from: 'user', text }]);
    setInput('');
    setBusy(true);

    try {
      const { data } = await api.post('/api/chat/message', { message: text });
      setMessages((prev) => [...prev, { from: 'bot', text: data.reply }]);
    } catch (error) {
      setMessages((prev) => [...prev, { from: 'bot', text: `I'm offline right now. ${errorMessage(error)}`, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={open ? 'chatfab chatfab--open' : 'chatfab'}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {open ? 'Close' : 'Ask'}
      </button>

      {open && (
        <section className="chatpanel" aria-label="Assistant">
          <header className="chatpanel__head">
            <strong>FeastMate assistant</strong>
            <span className="chatpanel__hint">TF-IDF intent classifier</span>
          </header>

          <div className="chatpanel__log" ref={scroller}>
            {messages.map((message, index) => (
              <p key={index} className={`bubble bubble--${message.from}${message.error ? ' bubble--error' : ''}`}>
                {message.text}
              </p>
            ))}
            {busy && <p className="bubble bubble--bot bubble--typing">…</p>}
          </div>

          <form className="chatpanel__form" onSubmit={send}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="What's on the menu?"
              aria-label="Message"
            />
            <button type="submit" className="btn btn--sm" disabled={busy}>
              Send
            </button>
          </form>
        </section>
      )}
    </>
  );
}
