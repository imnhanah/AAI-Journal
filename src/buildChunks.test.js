import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {rollup} from 'rollup';
import viteConfig from '../vite.config.js';

const output = viteConfig({mode:'production'}).build.rollupOptions.output;

test('vendor groups distinguish React itself from editors that depend on React', () => {
  for (const name of ['react','react-dom','scheduler']) {
    assert.equal(output.manualChunks(`/app/node_modules/${name}/index.js`),'react-runtime');
  }
  assert.equal(output.manualChunks('/app/node_modules/@tiptap/react/dist/index.js'),undefined);
  assert.equal(output.manualChunks('/app/node_modules/recharts/es6/index.js'),'charts');
});

test('production chunk policy keeps shared editor/chart dependencies acyclic and executable', async () => {
  const root = '/synthetic-build';
  const ids = {
    entry:`${root}/entry.js`, react:`${root}/node_modules/react/index.js`,
    chart:`${root}/node_modules/recharts/index.js`,
    editor:`${root}/node_modules/@tiptap/react/index.js`,
    equal:`${root}/node_modules/fast-equals/index.js`,
  };
  const modules = new Map([
    [ids.entry,`import {chart} from ${JSON.stringify(ids.chart)}; import {editor} from ${JSON.stringify(ids.editor)}; export const result = [chart,editor];`],
    [ids.react,'export const React = {version:"synthetic"};'],
    [ids.equal,'export const equal = (a,b) => a === b;'],
    [ids.chart,`import {React} from ${JSON.stringify(ids.react)}; import {equal} from ${JSON.stringify(ids.equal)}; export const chart = equal(React.version,"synthetic");`],
    [ids.editor,`import {React} from ${JSON.stringify(ids.react)}; import {equal} from ${JSON.stringify(ids.equal)}; export const editor = equal(React.version,"synthetic");`],
  ]);
  const warnings = [];
  const bundle = await rollup({
    input:ids.entry,
    plugins:[{name:'synthetic-vendor-modules',resolveId:id=>modules.has(id)?id:null,load:id=>modules.get(id)}],
    onwarn:warning=>warnings.push(warning),
  });
  const directory = await mkdtemp(join(tmpdir(),'aai-chunk-regression-'));
  try {
    const built = await bundle.generate({...output,format:'es',entryFileNames:'entry.mjs',chunkFileNames:'[name].mjs'});
    assert.equal(warnings.some(warning=>/CIRCULAR/.test(warning.code)),false);
    const chunks = new Map(built.output.filter(item=>item.type==='chunk').map(item=>[item.fileName,item]));
    const visiting = new Set(), visited = new Set();
    const visit = name => {
      assert.equal(visiting.has(name),false,`Circular eager chunk dependency: ${name}`);
      if (visited.has(name)) return;
      visiting.add(name);
      for (const imported of chunks.get(name).imports) if (chunks.has(imported)) visit(imported);
      visiting.delete(name); visited.add(name);
    };
    for (const name of chunks.keys()) visit(name);
    for (const chunk of chunks.values()) await writeFile(join(directory,chunk.fileName),chunk.code);
    const entry = built.output.find(item=>item.type==='chunk' && item.isEntry);
    assert.deepEqual((await import(pathToFileURL(join(directory,entry.fileName)).href)).result,[true,true]);
  } finally {
    await bundle.close();
    await rm(directory,{recursive:true,force:true});
  }
});
