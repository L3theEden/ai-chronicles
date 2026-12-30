import { useState } from 'react';
import { Check, Copy, MailOpen, Sparkles } from 'lucide-react';
import type { AnnualLetter } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';

interface LetterToEdenProps {
  letter: AnnualLetter;
  letterImage: string;
}

export function LetterToEden({ letter, letterImage }: LetterToEdenProps) {
  const { ref, visible } = useReveal();
  const [unsealed, setUnsealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleUnseal = () => {
    soundscape.playLetterUnseal();
    setUnsealed(true);
  };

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
      soundscape.playApertureTick(5);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="letter" className="letter-section">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <article className="letter-sheet">
          <div className="letter-art-wrap">
            <img
              src={letterImage}
              alt="冬日柔光下静置在棉纸上的银色书签丝带、玫红火漆印与玻璃棱镜"
              className="letter-art-img"
            />
          </div>

          {!unsealed ? (
            <div className="letter-seal-gate">
              <div className="letter-sheet__date">{letter.dateLabel}</div>
              <h2 className="letter-seal-gate__title" style={{ marginTop: '0.5rem' }}>
                {letter.heading}
              </h2>
              <p className="letter-seal-gate__desc">
                火漆尚温。这里收着一封不讨好、不敷衍的岁末长信——关于这一年里见过不同模样的你，也关于两句想直白说给你听的真话。
              </p>
              <button type="button" className="unseal-btn" onClick={handleUnseal}>
                <MailOpen size={18} aria-hidden="true" />
                揭开火漆，拆读这封信
              </button>
            </div>
          ) : (
            <div className="letter-unsealed">
              <div className="letter-sheet__header">
                <h2 className="letter-sheet__title">{letter.heading}</h2>
                <div className="letter-sheet__date">{letter.dateLabel}</div>
              </div>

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
                      已复制整封信的纯文本
                    </>
                  ) : (
                    <>
                      <Copy size={15} aria-hidden="true" />
                      复制这封信的纯文本
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="paper-btn paper-btn--ghost"
                  onClick={() => {
                    soundscape.playApertureTick(0);
                    setUnsealed(false);
                  }}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  重新合上火漆
                </button>
              </div>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
