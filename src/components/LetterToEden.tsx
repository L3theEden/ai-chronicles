import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { AnnualLetter } from '../years/types';

interface LetterToEdenProps {
  letter: AnnualLetter;
  letterImage: string;
}

export function LetterToEden({ letter, letterImage }: LetterToEdenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const plain = [
      letter.heading,
      letter.dateLabel,
      '',
      letter.salutation,
      '',
      ...letter.paragraphs.flatMap((p) => [p, '']),
      letter.signoff,
      '',
      letter.postscript,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="letter" className="letter-section">
      <div className="container">
        <article className="letter-sheet">
          <div className="letter-art-wrap">
            <img
              src={letterImage}
              alt="银色书签与火漆印静置在冬季信纸上的极简静物"
              className="letter-art-img"
            />
          </div>

          <h2 className="letter-sheet__title">{letter.heading}</h2>
          <div className="letter-sheet__date">{letter.dateLabel}</div>

          <div className="letter-sheet__body">
            <p className="letter-sheet__salutation">{letter.salutation}</p>
            {letter.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="letter-sheet__signoff">{letter.signoff}</div>
          {letter.postscript ? (
            <p className="letter-sheet__ps">{letter.postscript}</p>
          ) : null}

          <div className="letter-sheet__actions">
            <button type="button" className="paper-btn" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check size={15} aria-hidden="true" />
                  已复制完整信件纯文本
                </>
              ) : (
                <>
                  <Copy size={15} aria-hidden="true" />
                  复制这封信的纯文本
                </>
              )}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
