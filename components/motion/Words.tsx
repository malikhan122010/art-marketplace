/*
  Words — splits a heading into words so each can rise into view one after
  another (styles/motion.css .rv-words). Screen readers still hear the plain
  sentence, thanks to the aria-label on the parent.
*/
import { Fragment } from "react";

export function Words({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => (
        // The space goes OUTSIDE the masked word box (inside it, browsers drop it)
        <Fragment key={i}>
          <span className="w" aria-hidden>
            <span style={{ "--wi": i } as React.CSSProperties}>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}
