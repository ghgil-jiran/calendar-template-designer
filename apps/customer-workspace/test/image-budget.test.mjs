import test from 'node:test';
import assert from 'node:assert/strict';
import {createImageBudget,MAX_PROJECT_IMAGE_BYTES} from '../src/lib/projects/image-budget.ts';
const MB=1024*1024;
test('21 original-size template photos fit the existing 350 MB snapshot/backup budget',()=>{
 const budget=createImageBudget();
 for(let i=0;i<21;i++)budget.add(12*MB);
 assert.equal(budget.total,252*MB);
 budget.add(98*MB);assert.equal(budget.total,MAX_PROJECT_IMAGE_BYTES);
 assert.throws(()=>budget.add(1),/350MB/);
});
test('customer originals count toward the same budget, including early rejection',()=>{
 const budget=createImageBudget(100*MB);budget.add(250*MB);
 assert.throws(()=>budget.add(1),/350MB/);
 assert.throws(()=>createImageBudget(351*MB),/350MB/);
});
