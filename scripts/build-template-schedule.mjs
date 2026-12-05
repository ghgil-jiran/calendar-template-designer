import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const require=createRequire(new URL('../apps/customer-workspace/package.json',import.meta.url));
const webpack=require('next/dist/compiled/webpack/webpack');
webpack.init();
const source=fileURLToPath(new URL('../apps/customer-workspace/src/',import.meta.url));

export async function buildTemplateSchedule(output) {
  await new Promise((done,reject)=>{
    webpack.webpack({
      mode:'production',
      optimization:{minimize:false},
      devtool:false,
      entry:resolve(source,'features/materials/template-schedule-entry.tsx'),
      output:{path:output,filename:'template-schedule.bundle.js'},
      resolve:{alias:{'@':source},extensions:['.tsx','.ts','.js']},
      module:{rules:[{test:/\.tsx?$/,exclude:/node_modules/,use:fileURLToPath(new URL('./schedule-editor-typescript-loader.cjs',import.meta.url))}]},
    },(error,stats)=>{
      if(error||stats.hasErrors())reject(error||new Error(stats.toString({all:false,errors:true})));
      else done();
    });
  });
}
