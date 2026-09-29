import ts from 'typescript'; import fs from 'fs'; import path from 'path';
const root='/tmp/lab/e2/ink-cg/src';
const files=[]; (function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f); if(fs.statSync(p).isDirectory()) walk(p); else if(/\.tsx?$/.test(f)&&!f.endsWith('.d.ts')) files.push(p);}})(root);
const host={getScriptFileNames:()=>files,getScriptVersion:()=>'1',getScriptSnapshot:f=>fs.existsSync(f)?ts.ScriptSnapshot.fromString(fs.readFileSync(f,'utf8')):undefined,getCurrentDirectory:()=>root,getCompilationSettings:()=>({jsx:ts.JsxEmit.React,allowJs:true,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,moduleResolution:ts.ModuleResolutionKind.Bundler}),getDefaultLibFileName:o=>ts.getDefaultLibFilePath(o),fileExists:ts.sys.fileExists,readFile:ts.sys.readFile};
const ls=ts.createLanguageService(host); const prog=ls.getProgram(); const out=[];
for(const f of files){ const sf=prog.getSourceFile(f);
  ts.forEachChild(sf,function visit(n){
    let name=null,pos=null;
    if(ts.isFunctionDeclaration(n)&&n.name&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){name=n.name.text;pos=n.name.getStart();}
    if(ts.isVariableStatement(n)&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){for(const d of n.declarationList.declarations){if(ts.isIdentifier(d.name)&&d.initializer&&(ts.isArrowFunction(d.initializer)||ts.isFunctionExpression(d.initializer))){name=d.name.text;pos=d.name.getStart();}}}
    if(name){ const refs=ls.findReferences(f,pos)||[]; const callers=new Set();
      for(const r of refs) for(const e of r.references){ if(e.isDefinition) continue; const src=prog.getSourceFile(e.fileName); const tok=src.text.slice(e.textSpan.start+e.textSpan.length, e.textSpan.start+e.textSpan.length+1);
        // count call sites and JSX/usage (not imports/exports)
        const line=src.text.slice(src.text.lastIndexOf('\n',e.textSpan.start)+1, src.text.indexOf('\n',e.textSpan.start));
        if(/^\s*(import|export)\b/.test(line)) continue;
        if(tok==='('||tok==='<'||/[(,=<]\s*$/.test(src.text.slice(e.textSpan.start-3,e.textSpan.start))) callers.add(path.relative(root,e.fileName).replace(/\.tsx?$/,'')); }
      out.push({sym:name,file:path.relative(root,f),callers:[...callers].sort()}); }
  });
}
fs.writeFileSync('gt.json',JSON.stringify(out,null,1)); console.log(out.length,'exported functions;',out.filter(o=>o.callers.length).length,'with callers');
