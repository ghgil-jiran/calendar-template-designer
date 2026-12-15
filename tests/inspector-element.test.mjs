import assert from 'node:assert/strict';

await import('../apps/designer-studio/inspector-element.js');

const { apply } = globalThis.ACDLInspectorElement;
const text = { type: 'text', content: '기존', binding: 'school.name', style: {} };
apply(text, 'text-content', { content: '새 문구', binding: '' });
apply(text, 'text-style', {
  fontFamily: 'Noto Serif KR', fontSize: '24', fontWeight: '800', fontStyle: 'italic', underline: true, strike: true,
  textAlign: 'justify', verticalAlign: 'bottom', color: '#123456', letterSpacing: '-1.5', lineHeight: '1.65', opacity: '.75',
  background: true, backgroundColor: '#fff8dc', strokeWidth: '1.5', strokeColor: '#ffffff', strokeAlignment: 'outside', shadow: true,
  shadowX: '2', shadowY: '3', shadowBlur: '4', shadowColor: '#334455'
});
assert.deepEqual(text, {
  type: 'text', content: '새 문구', binding: null,
  style: {
    fontFamily: 'Noto Serif KR', fontSize: 24, fontWeight: 800, fontStyle: 'italic', textDecoration: 'underline line-through',
    textAlign: 'justify', verticalAlign: 'bottom', color: '#123456', letterSpacing: -1.5, lineHeight: 1.65, opacity: .75,
    background: true, backgroundColor: '#fff8dc', strokeWidth: 1.5, strokeColor: '#ffffff', strokeAlignment: 'outside', shadow: true,
    shadowX: 2, shadowY: 3, shadowBlur: 4, shadowColor: '#334455'
  }
});

const boundedText = { type: 'text', style: {} };
apply(boundedText, 'text-style', { fontSize: '500', fontWeight: '1200', textAlign: 'invalid', verticalAlign: 'invalid', letterSpacing: '-30', lineHeight: '8', opacity: '2', strokeWidth: '20', shadowX: '-80', shadowY: '80', shadowBlur: '100' });
assert.equal(boundedText.style.fontSize, 240);
assert.equal(boundedText.style.fontWeight, 900);
assert.equal(boundedText.style.textAlign, 'left');
assert.equal(boundedText.style.verticalAlign, 'top');
assert.equal(boundedText.style.letterSpacing, -20);
assert.equal(boundedText.style.lineHeight, 4);
assert.equal(boundedText.style.opacity, 1);
assert.equal(boundedText.style.strokeWidth, 10);
assert.equal(boundedText.style.shadowX, -50);
assert.equal(boundedText.style.shadowY, 50);
assert.equal(boundedText.style.shadowBlur, 50);

const image = { type: 'image', fit: 'cover', alt: '' };
apply(image, 'image-style', { fit: 'contain', alt: '학교 전경' });
assert.deepEqual(image, { type: 'image', fit: 'contain', alt: '학교 전경', lockAspect: true, opacity: 1, imageStyle: { brightness: 100, contrast: 100, saturation: 100, flipX: false, flipY: false } });

const frame = { x: 90, y: -5, width: 20, height: 2 };
apply(frame, 'geometry', { x: '95', y: '-10', width: '20', height: '2' });
assert.deepEqual(frame, { x: 95, y: -1, width: 20, height: 2 });
apply(frame, 'geometry', { x: 'not-a-number', y: '', width: '200', height: '50' });
assert.deepEqual(frame, { x: 95, y: -1, width: 200, height: 50 });

// A TC year can retain the artwork until the TE explicitly edits its style.
for (const artwork of [{themeYearStyle:{treatment:'serif'}},{themeYearArtwork:'data:image/webp;base64,AA=='}]) {
  const year = {type:'text',role:'year',binding:'calendar.year',content:'2027',x:5,y:8,width:40,height:10,style:{fontSize:40},...artwork};
  apply(year,'text-style',{fontFamily:'Noto Serif KR',fontSize:36,fontWeight:600});
  assert.equal(year.themeYearStyle,undefined);
  assert.equal(year.themeYearArtwork,undefined);
  assert.equal(year.binding,'calendar.year');
  assert.equal(year.content,'2027');
  assert.equal(year.style.fontFamily,'Noto Serif KR');
  assert.deepEqual([year.x,year.y,year.width,year.height],[5,8,40,10]);
}
