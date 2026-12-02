(() => {
 const libraryUrl = new URL('../pdf-tools/pdf-lib.min.js', document.currentScript.src);
 let libraryLoad;
 function loadLibrary() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  libraryLoad ??= new Promise((resolve, reject) => {
   const script = document.createElement('script');
   script.src = libraryUrl.href;
   script.onload = () => window.PDFLib ? resolve(window.PDFLib) : reject(new Error('PDF 최적화 모듈을 열 수 없습니다.'));
   script.onerror = () => reject(new Error('PDF 최적화 모듈을 불러오지 못했습니다.'));
   document.head.append(script);
  }).catch(error => { libraryLoad = undefined; throw error; });
  return libraryLoad;
 }

 async function optimize(original) {
  const {PDFDocument, PDFName, PDFRawStream, PDFDict, PDFArray, PDFStream} = await loadLibrary();
  const pdf = await PDFDocument.load(original, {updateMetadata:false, throwOnInvalidObject:true});
  const context = pdf.context;
  const objects = context.enumerateIndirectObjects();
  const byImage = new Map();
  const duplicates = new Map();
  // The dictionary includes decoding, dimensions and masks. Both it and the
  // encoded bytes must match before two image resources can share a reference.
  for (const [ref, object] of objects) {
   if (!(object instanceof PDFRawStream) || object.dict.get(PDFName.of('Subtype'))?.toString() !== '/Image') continue;
   const bytes = object.getContents();
   const hash = await crypto.subtle.digest('SHA-256', bytes);
   const key = object.dict.toString() + '|' + Array.from(new Uint8Array(hash)).join(',');
   const previous = byImage.get(key);
   if (previous && previous.bytes.length === bytes.length && previous.bytes.every((byte,index) => byte === bytes[index])) {
    duplicates.set(ref,previous.ref);
   } else {
    byImage.set(key,{ref,bytes});
   }
  }
  if (duplicates.size) {
   const visited = new WeakSet();
   function rewrite(object) {
    if (!(object instanceof PDFDict || object instanceof PDFArray || object instanceof PDFStream) || visited.has(object)) return;
    visited.add(object);
    if (object instanceof PDFStream) {
     rewrite(object.dict);
    } else if (object instanceof PDFDict) {
     for (const [key,value] of object.entries()) {
      if (duplicates.has(value)) object.set(key,duplicates.get(value));
      else rewrite(value);
     }
    } else {
     for (let index = 0; index < object.size(); index++) {
      const value = object.get(index);
      if (duplicates.has(value)) object.set(index,duplicates.get(value));
      else rewrite(value);
     }
    }
   }
   for (const [,object] of objects) rewrite(object);
   for (const ref of duplicates.keys()) context.delete(ref);
  }
  const optimized = await pdf.save({useObjectStreams:true, addDefaultPage:false, updateFieldAppearances:false});
  return optimized.length < original.length ? optimized : original;
 }

 window.ACDLPreviewPdfLossless = Object.freeze({optimize});
})();
