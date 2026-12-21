// Compile the exact shared UE schedule package before Vercel traces TE's Node function.
import ts from 'typescript';
import {mkdir, readdir, readFile, rm, writeFile, copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../apps/customer-workspace/packages/schedule-import/',import.meta.url));
const output=resolve(root,'dist');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
for(const file of await readdir(root)){
 if(!file.endsWith('.ts'))continue;
 const source=await readFile(resolve(root,file),'utf8');
 const {outputText,diagnostics}=ts.transpileModule(source,{fileName:file,reportDiagnostics:true,compilerOptions:{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,rewriteRelativeImportExtensions:true,verbatimModuleSyntax:true
 }});
 if(diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error))throw Error(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCurrentDirectory:()=>root,getCanonicalFileName:f=>f,getNewLine:()=> '\n'}));
 await writeFile(resolve(output,file.replace(/\.ts$/,'.js')),outputText);
}
await copyFile(resolve(root,'package.json'),resolve(output,'package.json'));
const {extractScheduleForm,SCHEDULE_IMPORT_VERSION}=await import('../apps/customer-workspace/packages/schedule-import/dist/index.js');
if(typeof extractScheduleForm!=='function')throw Error('Missing compiled schedule form handler');
console.log('Shared schedule runtime prepared:',SCHEDULE_IMPORT_VERSION);
