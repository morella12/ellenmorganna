import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {auditSchema, collectSources, describeError, renderReport, validateEvidence} from './audit-ui.mjs';

test('diagnóstico usa apenas status e não revela detalhes da requisição', () => {
  const message = describeError({status: 401, message: 'SECRET', request: 'SOURCE'});
  assert.match(message, /chave/);
  assert.doesNotMatch(message, /SECRET|SOURCE/);
  assert.match(describeError({status: 429}), /limite/);
  assert.match(describeError(new Error('SECRET')), /Verifique/);
  assert.doesNotMatch(describeError(new Error('SECRET')), /SECRET/);
});

test('coleta apenas fontes da UI e recusa contexto excessivo', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'ui-audit-'));
  try {
    for (const directory of ['src/app', 'src/components', 'src/i18n']) await mkdir(path.join(root, directory), {recursive: true});
    await writeFile(path.join(root, '.env'), 'SECRET=do-not-send');
    await writeFile(path.join(root, 'src/app/.env'), 'SECRET=do-not-send');
    await writeFile(path.join(root, 'src/app/page.tsx'), '<main />');
    const sources = await collectSources(root);
    assert.deepEqual(sources.map(({file}) => file), ['src/app/page.tsx']);
    assert.equal(sources[0].numbered, '1: <main />');
    await writeFile(path.join(root, 'src/app/page.tsx'), 'x'.repeat(160_001));
    await assert.rejects(collectSources(root), /160.000/);
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test('valida esquema e rejeita referências ou trechos inventados', () => {
  const sources = [{file: 'src/app/page.tsx', content: '<button>Enviar</button>'}];
  const finding = {priority: 'P1', category: 'funcionalidade', file: sources[0].file, line: 1, evidence: '<button>', problem: 'Sem ação', rationale: 'Impede contato', adjustment: 'Conectar formulário', verification: 'Enviar e conferir confirmação'};
  const report = auditSchema.parse({summary: 'Contato incompleto', findings: [finding], visualChecks: ['Testar teclado']});
  assert.equal(validateEvidence(report, sources), report);
  for (const change of [{file: '../.env'}, {line: 2}, {evidence: 'onClick'}, {evidence: ''}, {evidence: '   '}]) {
    assert.throws(() => validateEvidence(auditSchema.parse({...report, findings: [{...finding, ...change}]}), sources));
  }
  assert.throws(() => auditSchema.parse({...report, findings: [{...finding, priority: 'P0'}]}));
  const markdown = renderReport(report, sources, 'test-model');
  assert.match(markdown, /src\/app\/page.tsx:1/);
  assert.match(markdown, /não houve renderização/i);
  assert.match(markdown, /Testar teclado/);
});

test('LangChain interpreta resposta estruturada sem chamada externa', async () => {
  const {ChatOpenAI} = await import('@langchain/openai');
  let calls = 0;
  const report = {summary: 'Resposta simulada', findings: [], visualChecks: ['Verificar contraste renderizado']};
  const model = new ChatOpenAI({
    model: 'test-model', apiKey: 'test-key', maxRetries: 0,
    configuration: {fetch: async (_url, options) => {
      calls++;
      const request = JSON.parse(options.body);
      assert.equal(request.model, 'test-model');
      assert.equal(request.tools[0].function.name, 'ui_audit');
      return new Response(JSON.stringify({
        id: 'test', object: 'chat.completion', created: 0, model: 'test-model',
        choices: [{index: 0, finish_reason: 'tool_calls', message: {
          role: 'assistant', content: null,
          tool_calls: [{id: 'audit', type: 'function', function: {name: 'ui_audit', arguments: JSON.stringify(report)}}],
        }}],
      }), {headers: {'Content-Type': 'application/json'}});
    }},
  });
  const result = await model.withStructuredOutput(auditSchema, {name: 'ui_audit', method: 'functionCalling'}).invoke('Audite a interface.');
  assert.deepEqual(result, report);
  assert.equal(calls, 1);
});
