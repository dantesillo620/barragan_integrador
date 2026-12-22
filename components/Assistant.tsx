"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { type Mood, Servo } from "@/components/Servo";
import {
  type Action,
  back,
  change,
  type Draft,
  draftMessage,
  fields,
  isComplete,
  pending,
  type Reply,
  respond,
  start,
  step,
  topic,
  WELCOME,
} from "@/lib/assistant";
import { forMail, HELLO, questionMessage } from "@/lib/message";
import { mailHref, whatsappHref } from "@/lib/site";

type Message = { visitor?: boolean; text: string; card?: Draft };

/** Pausa corta para que se note que Servo reacciona. */
const THINK_MS = 450;

/** Se abre con cualquier boton que tenga popoverTarget="asistente". */
export function Assistant() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [actions, setActions] = useState<Action[]>(WELCOME.actions);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [mood, setMood] = useState<Mood>("idle");
  const [question, setQuestion] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const thinking = mood === "thinking";

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, thinking]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (visitor: string, reply: Reply, next: Draft | null) => {
    setMessages((m) => [...m, { visitor: true, text: visitor }]);
    setDraft(next);
    setMood("thinking");
    // el boton que tenia el foco desaparece; sin esto el teclado se queda sin lugar
    if (document.activeElement !== input.current) log.current?.focus({ preventScroll: true });
    timer.current = setTimeout(() => {
      setMessages((m) => [...m, reply]);
      setActions(reply.actions);
      setMood(reply.mood ?? "idle");
    }, THINK_MS);
  };

  const write = (text: string) => {
    const result = respond(text, draft);
    say(text, result.reply, result.draft);
  };
  const go = (label: string, next: Draft) => say(label, step(next), next);

  const complete = draft !== null && isComplete(draft);
  const message = complete ? draftMessage(draft) : question ? questionMessage(question) : HELLO;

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
        <a key={a.label} href={mailHref(draft ? `Cotización: ${draft.need}` : "Cotización", forMail(message))}>
          {a.label}
        </a>
      );
    const onClick = () => {
      if ("say" in a) write(a.say);
      else if ("need" in a) go(a.label, start(a.need));
      else if ("back" in a) go(a.label, back(draft!));
      else say(a.label, topic(a.ask), null);
    };
    const quiet = "back" in a || ("ask" in a && a.ask === "menu");
    return (
      <button key={a.label} type="button" className={quiet ? "quiet" : undefined} onClick={onClick}>
        {a.label}
      </button>
    );
  };

  const at = draft ? pending(draft) : -1;
  const status = thinking ? "Pensando…" : at >= 0 ? `Pregunta ${at + 1} de ${draft!.answers.length}` : "Asistente automático";

  return (
    <>
      <button type="button" className="ask-float" popoverTarget="asistente" aria-label="Pregúntale a Servo">
        <Servo />
        <span className="ask-text">
          Pregúntale a Servo
          <small>Responde al instante</small>
        </span>
        <i className="ask-led" aria-hidden="true" />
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
          <Servo mood={mood} />
          <div>
            <h2 id="asistente-titulo">Servo</h2>
            <p>{status}</p>
          </div>
          <button type="button" popoverTarget="asistente" popoverTargetAction="hide" aria-label="Cerrar asistente">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
          {draft ? (
            <div className="chat-steps" aria-hidden="true">
              {draft.answers.map((a, i) => (
                <i key={i} className={a !== null ? "done" : i === at ? "now" : undefined} />
              ))}
            </div>
          ) : null}
        </header>
        <div ref={log} className="chat-log" role="log" aria-label="Conversación" tabIndex={0}>
          {messages.map((m, i) => (
            <Fragment key={i}>
              {m.card ? (
                <dl className="chat-card">
                  <div>
                    <dt>Me interesa</dt>
                    <dd>{m.card.need}</dd>
                  </div>
                  {fields(m.card).map(([label, value], j) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                      {m.card === draft && !thinking ? (
                        <dd className="edit">
                          <button
                            type="button"
                            aria-label={`Cambiar ${label.toLowerCase()}`}
                            onClick={() => go(`Cambiar ${label.toLowerCase()}`, change(draft!, j))}
                          >
                            Cambiar
                          </button>
                        </dd>
                      ) : null}
                    </div>
                  ))}
                </dl>
              ) : null}
              <p className={m.visitor ? "visitor" : undefined}>{m.text}</p>
            </Fragment>
          ))}
          {thinking ? (
            <p className="typing" aria-hidden="true">
              <i />
              <i />
              <i />
            </p>
          ) : (
            <div className="chat-actions">{actions.map(render)}</div>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const field = input.current!;
            const text = field.value.trim();
            if (!text || thinking) return;
            field.value = "";
            if (!draft || complete) setQuestion(text);
            write(text);
          }}
        >
          <input
            ref={input}
            aria-label="Escribe tu mensaje"
            placeholder={at >= 0 ? "Escribe tu respuesta" : "Escribe tu pregunta"}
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
