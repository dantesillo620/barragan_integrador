"use client";

import { useEffect, useRef, useState } from "react";
import { type Action, type Draft, type Reply, isComplete, respond, step, summary, topic, WELCOME } from "@/lib/assistant";
import { mailHref, whatsappHref } from "@/lib/site";

type Message = { from: "visitor" | "assistant"; text: string };

/** Se abre con cualquier boton que tenga popoverTarget="asistente". */
export function Assistant() {
  const [messages, setMessages] = useState<Message[]>([{ from: "assistant", text: WELCOME.text }]);
  const [actions, setActions] = useState<Action[]>(WELCOME.actions);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [question, setQuestion] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages]);

  const say = (visitor: string, reply: Reply, next: Draft | null) => {
    setMessages((m) => [...m, { from: "visitor", text: visitor }, { from: "assistant", text: reply.text }]);
    setActions(reply.actions);
    setDraft(next);
    // el boton que tenia el foco desaparece; sin esto el teclado se queda sin lugar
    log.current?.focus({ preventScroll: true });
  };

  const write = (text: string) => {
    const result = respond(text, draft);
    say(text, result.reply, result.draft);
  };

  const message =
    draft && isComplete(draft)
      ? `Hola, vengo de la página de Barragán Integrador.\n${summary(draft)}`
      : `Hola, vengo de la página de Barragán Integrador.${question ? ` Mi pregunta: ${question}` : " Quiero más información."}`;

  const render = (a: Action) => {
    if ("href" in a)
      return (
        <a key={a.label} href={a.href} onClick={() => panel.current?.hidePopover()}>
          {a.label}
        </a>
      );
    if ("send" in a)
      return a.send === "whatsapp" ? (
        <a key={a.label} className="main" href={whatsappHref(message)} target="_blank" rel="noopener">
          {a.label}
        </a>
      ) : (
        <a key={a.label} href={mailHref("Cotización", message)}>
          {a.label}
        </a>
      );
    const onClick = () => {
      if ("say" in a) write(a.say);
      else if ("need" in a) {
        const next = { need: a.need, answers: [] };
        say(a.label, step(next), next);
      } else say(a.label, topic(a.ask), null);
    };
    return (
      <button key={a.label} type="button" onClick={onClick}>
        {a.label}
      </button>
    );
  };

  return (
    <>
      <button type="button" className="ask-float" popoverTarget="asistente">
        ¿Tienes dudas?
      </button>
      <div
        ref={panel}
        id="asistente"
        className="assistant"
        popover="auto"
        role="dialog"
        aria-labelledby="asistente-titulo"
        onToggle={(e) => {
          if (e.newState !== "open") return;
          log.current?.scrollTo({ top: log.current.scrollHeight });
          // en celular no, para que el teclado no tape la conversacion
          if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
          else log.current?.focus();
        }}
      >
        <header>
          <div>
            <h2 id="asistente-titulo">¿Cómo te ayudamos?</h2>
            <p>Respuestas automáticas</p>
          </div>
          <button type="button" popoverTarget="asistente" popoverTargetAction="hide" aria-label="Cerrar asistente">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div ref={log} className="chat-log" role="log" aria-label="Conversación" tabIndex={0}>
          {messages.map((m, i) => (
            <p key={i} className={m.from === "visitor" ? "visitor" : undefined}>
              {m.text}
            </p>
          ))}
          <div className="chat-actions">{actions.map(render)}</div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const field = input.current!;
            const text = field.value.trim();
            if (!text) return;
            field.value = "";
            if (!draft || isComplete(draft)) setQuestion(text);
            write(text);
            field.focus();
          }}
        >
          <input
            ref={input}
            aria-label="Escribe tu mensaje"
            placeholder="Escribe aquí"
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" className="btn small">
            Enviar
          </button>
        </form>
      </div>
    </>
  );
}
