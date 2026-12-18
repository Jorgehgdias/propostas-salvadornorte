# Propostas de Crédito · Região Salvador Norte

Kanban de propostas de crédito do segmento Empresas (Líder: Jorge Guerra).
A tela é uma página única (`index.html`) publicada no GitHub Pages; os dados ficam numa planilha Google Sheets no seu Drive, acessada por um pequeno script (`Code.gs`).

```
Celular / computador  ──►  index.html (GitHub Pages)  ──►  Apps Script (Code.gs)  ──►  Planilha no Drive
```

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | A ferramenta inteira (kanban, detalhes, indicadores). |
| `Code.gs` | O "banco de dados": lê e grava na planilha. Vai dentro da planilha, em Apps Script. |
| `README.md` | Este guia. |

---

## 1. Planilha + Apps Script (uma vez só, ~5 min)

1. No Google Drive: **Novo → Planilhas Google**. Dê o nome *Propostas Salvador Norte*.
2. Na planilha: **Extensões → Apps Script**.
3. Apague o que estiver no editor, cole todo o conteúdo de `Code.gs`.
4. Salve (ícone de disquete). Não precisa colocar senha no código: ela é definida na primeira conexão pelo ⚙ da ferramenta.
5. No menu de funções (ao lado de "Executar"), escolha **setup** → **Executar**. Autorize com sua conta Google
   (se aparecer "app não verificado": *Avançado → Acessar projeto*). Isso cria as abas **Propostas** e **Historico**.
6. **Implantar → Nova implantação** → engrenagem → **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
7. **Implantar** e copie a **URL do app da Web** (termina em `/exec`).

> Quem tem a URL **e** a senha consegue ler/gravar. Sem a senha, a API recusa.

**Alterou o `Code.gs` depois?** Implantar → Gerenciar implantações → lápis → Versão: *Nova versão* → Implantar. A URL continua a mesma.

## 2. Publicar no GitHub (link para celular e computador)

1. Em github.com: **New repository** → nome `propostas-salvadornorte` → Public → Create.
2. **Add file → Upload files** → envie `index.html` (e o `README.md`, se quiser) → **Commit changes**.
3. **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main` / `/ (root)` → **Save**.
4. Em 1–2 minutos o link fica pronto: `https://jorgehgdias.github.io/propostas-salvadornorte/`

> O GitHub Pages gratuito exige repositório público. Só o **código** fica público — nenhum dado de cliente vai para o GitHub.

## 3. Conectar a ferramenta à planilha

1. Abra o link → toque em **⚙** (canto superior direito).
2. Cole a URL `/exec`, crie uma senha (mín. 6 caracteres) → **Testar** → **Salvar**. Essa primeira senha fica registrada na planilha; nos outros aparelhos use a mesma.
   Esqueceu? No Apps Script, rode a função `apagarSenha` e conecte de novo com uma senha nova.
3. Faça isso uma vez em cada aparelho (fica salvo no navegador).
   Para não precisar colar a URL em cada aparelho, coloque-a em `CONFIG.API_URL` no topo do script do `index.html` — aí só a senha é pedida.

**App no celular:** quem abre o link vê o botão **📲 Instalar**. No Android (Chrome) instala com um toque; no iPhone (Safari) o botão mostra o passo a passo de "Adicionar à Tela de Início". No iPhone, o app instalado pede o link de convite uma vez (⚙ → campo "Recebeu um link de convite? Cole aqui").

**Ditado por voz:** os campos Razão Social, Gerente, Plano Comercial e Motivo têm o botão 🎤: toque, fale e o texto aparece. Se o celular não permitir, use o 🎤 do próprio teclado.

**Cadastro:** obrigatórios só Razão Social, Valor, Tipo, Nº AG e Nº PO. Tipo, status, garantias e documentos são etiquetas de um toque; CNPJ, plano comercial e motivo ficam em "Mais detalhes". O botão **Salvar e nova** agiliza quando há várias propostas, e o último gerente usado já vem preenchido.

**Link de acesso:** toque em ⚙ → **🔗 Link de acesso** (ou 📲 Instalar → Copiar link de acesso). Quem abre esse link entra direto, sem senha, e o app instalado a partir dele também. Envie só no privado.

**No celular:** abra o link e use *Adicionar à tela inicial* — vira um ícone como um app.

---

## Como a ferramenta funciona

**Quadro**
- 8 colunas: Pipeline, Submetida, Aguardando CD, Aprovada, Devolvida, Negada, Formalizada, Sala On-line — cada uma com rolagem própria, contador e soma do valor.
- Arrastar e soltar entre colunas (no celular: segure o card ~0,2 s e arraste). Ao soltar em **Devolvida** ou **Negada**, a ferramenta pede o motivo.
- Card resumido: tipo, valor, AG, PO, gerente, **data de inserção**, **data/hora da última modificação** e o selo **⏱ dias no status** (verde < 3 dias, amarelo 3–6, vermelho ≥ 7 piscando). Ajuste em `CONFIG.ALERT_DAYS`.
- **⧉ Copiar** no card gera um resumo pronto para WhatsApp/e-mail; **⧉ Copiar coluna** copia a lista inteira da coluna.
- **Detalhar** abre todos os campos (CNPJ com máscara, garantias, checklist de documentos com contador, plano comercial, motivo, histórico de status) e permite excluir.
- Busca por empresa, CNPJ, AG, PO ou gerente; filtros por gerente e tipo. Ao buscar, o mês atual mostra também propostas já encerradas em meses anteriores.
- Atualiza sozinha a cada 30 s e ao voltar para a aba.

**Meses**
- O mês atual mostra tudo que teve movimento no mês **+** o que segue em aberto vindo de meses anteriores (o selo de dias denuncia as paradas).
- Meses anteriores (‹ ›) mostram o quadro **como estava no último dia daquele mês**, reconstruído pelo histórico, em modo somente leitura.
- Status de encerramento (não passam para o mês seguinte): Negada, Formalizada, Sala On-line — ajuste em `FINAL` se Sala On-line for etapa intermediária.

**Indicadores (rodapé — toque na barra para expandir)**
- *Propostas no mês por status:* quantas propostas **entraram** em cada etapa no mês, com valor e variação vs mês anterior (cada proposta conta 1 vez por etapa).
- *Desafio:* Aprovadas e Formalizadas vs mês anterior — barra de progresso, quanto falta em R$, dias úteis restantes e, por tipo, selo 🏆 animado quando o volume supera o mês anterior.
- *Tipo × status:* quantidade e valor por tipo em cada status; células de Aprovada/Formalizada que superam o mês anterior brilham em verde. Passe o mouse (ou toque) para ver o número do mês anterior.
- Os filtros de gerente e tipo também filtram os indicadores.

## Planilha (para análise manual)

**Aba `Propostas`** — uma linha por proposta: ID, Razão Social, CNPJ, Valor (R$), Tipo, Garantias, Nº AG, Nº PO, Gerente, Status, Documentos em pasta, Qtd docs, Plano Comercial, Motivo, Inserido em, Modificado em, No status desde, Histórico (JSON).
- Valores e datas são gravados como número/data de verdade → funcionam em tabela dinâmica e filtros.
- Pode acrescentar colunas suas no fim: a ferramenta não apaga.
- Pode digitar uma linha à mão: na próxima leitura ela ganha um ID e aparece no quadro.

**Aba `Historico`** — uma linha por mudança de status (Data, ID, Razão Social, Tipo, Valor, De, Para, Gerente). Ideal para medir tempo por etapa e conversão.

---

## Pontos de melhoria (mesma estrutura de dados)

Melhorias que aproveitam as colunas que já existem:

1. **Alerta automático de propostas paradas** — gatilho diário no Apps Script lê `No status desde` e envia e-mail/Google Chat com as propostas acima do prazo por etapa (ex.: Aguardando CD > 5 dias).
2. **SLA por etapa** em vez de um único prazo — tabela `{status: dias}` no `CONFIG` (Aguardando CD costuma ter prazo diferente de Pipeline).
3. **Tempo médio por etapa e funil de conversão** — já dá para calcular pelo `Histórico`: Pipeline → Submetida → Aprovada → Formalizada, taxa de devolução e negativa por tipo.
4. **Ranking e desafio por gerente** — mesma gamificação do rodapé, agrupada pela coluna Gerente.
5. **Checklist obrigatório por tipo** — bloquear "Submetida" se faltar documento essencial (ex.: Home Equity sem *Documento imóveis*; Kgiro sem *Fluxo de Caixa*).
6. **Validação de CNPJ e alerta de duplicidade** — dígitos verificadores e aviso quando já existe proposta aberta com o mesmo CNPJ + tipo.
7. **Análise de motivos** — nuvem/ranking dos termos mais comuns em Motivo de Devolução/Negativa para atacar as causas recorrentes.
8. **Projeção de fechamento do mês** — ritmo diário × dias úteis restantes para prever se Aprovado/Formalizado vai superar o mês anterior.
9. **Aba "Painel" na planilha** — fórmulas `QUERY` prontas (por mês, tipo, status e gerente) para a análise manual não depender de montar tabela dinâmica.
10. **Concorrência e segurança** — hoje vale a última gravação; um carimbo de versão por linha evita sobrescrever edição simultânea. Trocar a senha compartilhada por login Google restrito ao domínio da empresa.
11. **Arquivamento** — mover propostas encerradas há mais de 12 meses para uma aba `Arquivo`, mantendo a planilha leve e o carregamento rápido.

Melhorias que exigiriam colunas novas: valor aprovado ≠ valor solicitado, data prevista de formalização, taxa/prazo da operação, meta mensal por tipo (aba `Metas`), categoria padronizada de motivo.
