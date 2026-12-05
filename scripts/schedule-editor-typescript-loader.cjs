const ts = require('../apps/customer-workspace/node_modules/typescript');
module.exports = function(source){
  return ts.transpileModule(source,{compilerOptions:{
    jsx:ts.JsxEmit.ReactJSX, target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.ESNext,
  }}).outputText;
};
