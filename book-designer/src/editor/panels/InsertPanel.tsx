import { imageEl, NO_FILL, para, shapeEl, solid, textEl, tocEl } from '../../model/defaults';
import { fontStack } from '../../render/fonts';
import { ORNAMENTS, ornamentSvg } from '../../render/ornaments';
import { book } from '../../store/state';
import { addElement, centered, placementArea } from '../actions';
import { Icon, Section } from '../controls';

export function InsertPanel() {
  const b = book.value;
  if (!b) return null;
  const accent = b.styles.label?.color ?? '#8a6a2f';
  const presets: { style: string; label: string; text: string; w: number; h: number; extra?: object }[] = [
    { style: 'title', label: 'Title', text: 'Title', w: 150, h: 30 },
    { style: 'chapter', label: 'Chapter title', text: 'Chapter Title', w: 140, h: 20 },
    { style: 'heading', label: 'Heading', text: 'Heading', w: 120, h: 12 },
    { style: 'body', label: 'Body text', text: 'Write your text here. Double-click to edit.', w: 120, h: 60 },
    { style: 'lead', label: 'Large text', text: 'A line or two of large text.', w: 140, h: 30 },
    { style: 'caption', label: 'Caption', text: 'Caption', w: 100, h: 10 },
    { style: 'quote', label: 'Pull quote', text: '“A memorable line.”', w: 130, h: 30 },
    { style: 'label', label: 'Label', text: 'LABEL', w: 80, h: 8 },
    { style: 'small', label: 'Small print', text: 'Small print', w: 100, h: 14 },
  ];
  return (
    <div class="panel-body">
      <Section title="Text">
        <div class="preset-list">
          {presets.map((pr) => {
            const s = b.styles[pr.style];
            if (!s) return null;
            return (
              <button
                type="button"
                class="preset"
                onClick={() => {
                  const a = placementArea();
                  addElement(textEl(centered(Math.min(pr.w, a.w), pr.h), para(pr.text), pr.style));
                }}
                style={{ fontFamily: fontStack(s.font), fontStyle: s.italic ? 'italic' : 'normal', fontWeight: s.weight, textTransform: s.uppercase ? 'uppercase' : 'none', letterSpacing: `${s.tracking}em` }}
              >
                {pr.label}
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Pictures & shapes">
        <div class="shape-grid">
          <button type="button" onClick={() => addElement(imageEl(centered(100, 75)))} title="Empty picture frame">
            <span class="sg-rect ph-mini" />
            Picture frame
          </button>
          <button type="button" onClick={() => addElement(imageEl(centered(80, 80), { radius: 40 }))} title="Round picture frame">
            <span class="sg-circle ph-mini" />
            Round frame
          </button>
          <button type="button" onClick={() => addElement(shapeEl(centered(80, 50), { fill: solid(accent) }))}>
            <span class="sg-rect" style={{ background: accent }} />
            Box
          </button>
          <button type="button" onClick={() => addElement(shapeEl(centered(60, 60), { shape: 'ellipse', fill: solid(accent) }))}>
            <span class="sg-circle" style={{ background: accent }} />
            Circle
          </button>
          <button type="button" onClick={() => addElement(shapeEl(centered(100, 4), { shape: 'line', fill: NO_FILL, stroke: { width: 0.5, color: accent } }))}>
            <span class="sg-line" style={{ background: accent }} />
            Line
          </button>
          <button
            type="button"
            onClick={() => {
              const a = placementArea();
              addElement(shapeEl({ x: a.x - 4, y: a.y - 4, w: a.w + 8, h: a.h + 8 }, { fill: NO_FILL, stroke: { width: 0.6, color: accent }, double: true }));
            }}
          >
            <span class="sg-frame" style={{ borderColor: accent }} />
            Page frame
          </button>
          <button type="button" onClick={() => addElement(shapeEl(centered(120, 60), { fill: { type: 'linear', angle: 180, from: '#2b2357', to: '#e07a5f' } }))}>
            <span class="sg-rect" style={{ background: 'linear-gradient(#2b2357,#e07a5f)' }} />
            Gradient
          </button>
          <button type="button" onClick={() => addElement(tocEl(centered(130, 120)))}>
            <span class="sg-toc"><Icon name="toc" /></span>
            Contents list
          </button>
        </div>
      </Section>
      <Section title="Ornaments">
        <div class="orn-grid">
          {ORNAMENTS.map((o) => {
            const { viewBox, inner } = ornamentSvg(o.id, 1.6);
            const [, , vw, vh] = viewBox.split(' ').map(Number);
            const w = vw > vh ? 70 : 36;
            return (
              <button
                type="button"
                title={o.name}
                style={{ color: accent }}
                onClick={() => addElement(shapeEl(centered(w, (w * vh) / vw), { shape: 'ornament', ornament: o.id, fill: solid(accent), stroke: { width: 1.6, color: accent } }))}
              >
                <svg viewBox={viewBox} dangerouslySetInnerHTML={{ __html: inner }} />
              </button>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
