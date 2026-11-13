# Auditoria de UI/UX com LangChain

Rotina de análise estática em português, separada do site. Usa a integração
oficial `@langchain/openai` e saída estruturada validada com Zod. O repositório
[LangChain](https://github.com/langchain-ai/langchain) aponta para a implementação
[JavaScript/TypeScript](https://github.com/langchain-ai/langchainjs), adequada ao
Node já utilizado neste projeto. Implementação baseada na
[documentação de modelos](https://docs.langchain.com/oss/javascript/langchain/models).

## Executar

Requer Node 22.9 ou superior e as dependências de desenvolvimento instaladas
com `npm install`.

1. Confira os arquivos que serão analisados, sem chamar IA:

   ```powershell
   npm run audit:ui -- --dry-run
   ```

2. Crie `.env.audit.local` na raiz do projeto com estas duas linhas,
   substituindo o texto de exemplo pela sua chave:

   ```dotenv
   OPENAI_API_KEY=sua-chave-aqui
   UI_AUDIT_MODEL=gpt-4.1
   ```

   O comando carrega esse arquivo automaticamente. Ele é ignorado pelo Git
   e não faz parte dos arquivos enviados para análise. Variáveis já definidas
   no ambiente têm prioridade sobre o arquivo. `UI_AUDIT_MODEL` escolhe a IA;
   `functionCalling` já está configurado na rotina e não exige outra ação.
   Não coloque a chave em arquivos do site ou em variáveis `NEXT_PUBLIC_*`.

3. Gere a auditoria:

   ```powershell
   npm run audit:ui
   ```

   Para salvar apenas o relatório em Markdown, sem o cabeçalho do npm:

   ```powershell
   npm run --silent audit:ui > ui-audit.md
   ```

4. Execute as verificações locais da rotina:

   ```powershell
   npm run test:audit-ui
   ```

A execução normal envia o conteúdo dos arquivos `.ts`, `.tsx`, `.css`, `.scss`
e `.json` de `src/app`, `src/components` e `src/i18n` ao provedor configurado
no cliente OpenAI. Revise esses arquivos antes de executar: a seleção de pastas
não detecta segredos colocados indevidamente dentro do código. Arquivos de
ambiente, imagens, dependências e links simbólicos não são coletados.
O contexto tem limite de 160.000 caracteres numerados; ao exceder o limite,
a rotina falha sem enviar contexto parcial. Isso não garante compatibilidade
com a janela de contexto de todos os modelos. A API pode gerar custos.

## Critérios e saída

O relatório traz resumo, achados ordenados em P1/P2/P3, categoria, arquivo,
linha, trecho literal, impacto técnico, ajuste mínimo e como verificar.
As categorias cobrem funcionalidade, grid, hierarquia, tipografia, cores,
acessibilidade e marca. Cada referência e trecho são conferidos localmente;
uma referência inválida interrompe a emissão do relatório.

A direção proposta preserva a identidade escura/roxa e trata 60-30-10 como
orientação de composição: base dominante, superfícies secundárias e acento
reservado a ações/destaques. A rotina não apresenta essa proporção como
medição real nem como requisito de acessibilidade.

Não há navegador nesta rotina. Ela não mede contraste renderizado, área de
cores, sobreposição, tamanho dos alvos ou funcionamento de interações. Esses
itens aparecem como verificações pendentes em 320, 375, 768, 1024 e 1440 px,
com teclado, zoom de 200% e movimento reduzido. A IA pode errar mesmo com
trechos válidos: o relatório exige revisão humana e não certifica WCAG.
Não há alterações automáticas no código nem bloqueio automático de CI.

## Pontos já identificados na leitura inicial do código

Estes achados são da inspeção do código, não de uma execução do LangChain:

- **P1 — navegação sem destino.** Em
  `src/components/Navbar/navbar.component.tsx`, os itens são botões sem ação
  de navegação; no celular apenas fecham o menu. Criar âncoras reais para
  seções com IDs correspondentes, compensar o menu fixo com `scroll-margin-top`
  e só manter Portfólio quando houver uma seção de trabalhos. Testar todos
  os links com teclado e em ambas as línguas.
- **P1 — contato não concluído.** Em `src/app/[locale]/page.tsx`, CTA,
  botões dos serviços e Enviar não têm destino/ação; o e-mail não pertence
  a um formulário e não tem rótulo. Definir o canal real de contato, ligar
  o CTA a ele e usar rótulo visível, validação e estados de envio/erro/sucesso
  quando houver integração. O projeto exporta HTML estático: envio requer
  um serviço externo ou outra infraestrutura, não uma Server Action presumida.
- **P2 — cards estreitos no tablet.** `md:grid-cols-4` com `p-8` e `gap-6`
  deixa aproximadamente 30 px de conteúdo por card em uma viewport de 768 px
  (768 − 64 de margens − 72 de gaps, dividido por quatro, menos 64 de padding
  e bordas). Propor `sm:grid-cols-2 xl:grid-cols-4` e padding de 24 px,
  verificando os títulos nas duas línguas.
- **P2 — formulário e escolha de idioma sem adaptação estreita.** As linhas
  flexíveis não quebram; o input conserva largura mínima intrínseca.
  Usar coluna na menor largura, linha a partir de `sm`, `min-w-0` no input
  e largura total no botão quando empilhado. Validar a 320 px e zoom de 200%.
- **P2 — contraste dos ícones.** Os ícones usam `text-brand-purple`
  (`#1e0d36`) sobre um fundo já escuro e translúcido. Reservar esse roxo
  profundo às superfícies e escolher um tom claro para ícones informativos
  e foco, verificando a composição real dos fundos. O gradiente do título
  termina no mesmo roxo escuro; avaliar também essa extremidade renderizada.
- **P2 — família tipográfica sem aplicação explícita.** O layout define
  variáveis Geist, mas `font-sans` não é associado a elas no `@theme`;
  Archivo/Corinthia são declaradas sem uso nos componentes ativos. Escolher
  uma família de leitura, associar o token sans e limitar itálico/caixa alta
  aos destaques. Remover o itálico do contêiner inteiro da seção Sobre.
- **P2 — idioma do documento fixo.** `src/app/layout.tsx` declara `lang="en"`
  também para conteúdo português. Fazer o idioma do documento acompanhar
  a rota, respeitando a organização de layouts e a exportação estática;
  traduzir também os rótulos do menu móvel. Conferir o HTML final de `/pt`
  e `/en` com leitor de tela.
- **P2 — posicionamento inconsistente.** Os textos alternam entre sistemas,
  jogos, serviços individuais e uma equipe; o contato promete conceito de
  jogo. Uniformizar a proposta nas duas línguas e validar as estatísticas
  com a autora antes de usá-las como prova. Corrigir a acentuação portuguesa.
- **P3 — ritmo visual.** Manter a base escura, superfícies roxas discretas
  e escolher um acento principal para ações; ciano e rosa hoje competem
  em títulos, botões e seleção de idioma. Não substituir cores apenas para
  atingir uma porcentagem. Alinhar o conteúdo da navbar ao mesmo contêiner
  das seções e usar uma escala consistente de 16/24/32/48/64/96 px.

A leitura inicial também encontrou dois erros de lint preexistentes em
`Profile` e `Resume` e um aviso de import não utilizado em `Button`.
Esses componentes não aparecem como consumidores na página ativa; não
devem ser confundidos com falhas visíveis dessa página.
