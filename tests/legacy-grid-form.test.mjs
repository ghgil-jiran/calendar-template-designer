import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import '../apps/designer-studio/inspector-form.js';
import '../apps/designer-studio/shared-screen-grid-presentation.js';
const editing=readFileSync(new URL('../apps/designer-studio/features/object-editing.js',import.meta.url),'utf8');
const markup=editing.match(/<input id="grid-weekdayRuleWidth"[^>]*>/)[0];
const optional=markup.match(/data-optional="([^"]+)"/)?.[1];
const grid=globalThis.ACDLSharedGridPresentation;
const validator=globalThis.ACDLInspectorForm;
function validate(value){
 const field={value,dataset:{optional},min:'0',max:'8',classList:{add(){},remove(){}},closest(){return null}};
 return validator.validate({querySelectorAll(selector){return selector==='input[pattern]'?[]:[field]}}).valid;
}
test('legacy missing weekday separator width allows new style and inherits original line width',()=>{
 assert.equal(validate(''),true);
 const style=grid.normalizeAppearance({weekdayRuleWidth:''});
 assert.equal(style.weekdayRuleWidth,undefined);
 assert.equal(grid.appearanceVariables(style)['--calendar-weekday-rule-width'],undefined);
});
test('explicit 0 remains 0; valid positive values persist; out-of-range input refused',()=>{
 for(const value of ['0','0.5','8']){
  assert.equal(validate(value),true);
  assert.equal(grid.appearanceVariables(grid.normalizeAppearance({weekdayRuleWidth:value}))['--calendar-weekday-rule-width'],Number(value)+'px');
 }
 for(const value of ['-1','9','abc'])assert.equal(validate(value),false);
});
