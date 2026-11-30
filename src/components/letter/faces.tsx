import { splitParagraphs, greeting, coverLine, type SheetContent } from "./sheet";
import letter from "./Letter.module.css";

const Paragraphs = ({ text }: { text: string }) => (
  <>
    {splitParagraphs(text).map((p, i) => (
      <p key={i}>{p}</p>
    ))}
  </>
);

export function TopFace({ content }: { content: SheetContent }) {
  return (
    <>
      <h2>{greeting(content.recipientName)}</h2>
      <Paragraphs text={content.panels[0] ?? ""} />
    </>
  );
}

export function MidFace({ content }: { content: SheetContent }) {
  return <Paragraphs text={content.panels[1] ?? ""} />;
}

export function BottomFace({ content }: { content: SheetContent }) {
  const sig = content.signature.trim();
  return (
    <>
      <Paragraphs text={content.panels[2] ?? ""} />
      {sig ? <p className={letter.sign}>{sig}</p> : null}
    </>
  );
}

export function CoverFace({ content }: { content: SheetContent }) {
  return (
    <div className={letter.coverBox}>
      <span className={letter.mark} />
      <h2 className={letter.cover}>{coverLine(content.recipientName)}</h2>
    </div>
  );
}

export function FaceContent({ index, content }: { index: number; content: SheetContent }) {
  if (index === 0) return <TopFace content={content} />;
  if (index === 1) return <MidFace content={content} />;
  return <BottomFace content={content} />;
}
