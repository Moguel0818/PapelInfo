# Música no Papel

Gerador de **etiquetas para fitas VHS** e de **encartes de letras para vinil**, para imprimir em folha A4 nas medidas certas, recortar e colar.

Funciona inteiro no navegador: não tem servidor, cadastro nem envio de dados. Abra o `index.html` ou publique a pasta no GitHub Pages ou no Neocities.

![Tela das etiquetas VHS](docs/tela-etiquetas.png)

## Etiquetas VHS

Para cada fita, o site monta quatro etiquetas:

| Etiqueta | Medida padrão | Para quê |
|---|---|---|
| **Face** | 77,8 × 46 mm | Em cima da fita: número, título, data, tipo de gravação e o índice com os tempos |
| **Lombada** | 147,6 × 17,4 mm | A frente da fita, que fica à mostra na estante |
| **Tombo** | 46 × 14 mm | Só o número e o código de barras. Serve para quando a fita já tem a etiqueta original escrita à mão, que não deve ser coberta |
| **Cartão de conteúdo** | 95 × 180 mm | O índice completo, com detalhes de cada trecho, para guardar dentro da caixa |

As medidas da face e da lombada são as das etiquetas Avery 5199, o padrão mais comum. O padrão europeu (Avery L7671/L7674) também está disponível. Em **Medidas e corte** dá para usar a medida da sua própria fita.

![A etiqueta desenhada sobre a fita](docs/na-fita.png)

### Quatro visuais

*Arquivo* (sóbrio, para a coleção ficar uniforme), *Anos 90* (papel creme com faixas), *Caneta* (pautada, título escrito à mão) e *TV* (fundo preto com o REC). A cor de destaque pode ser trocada.

![Os quatro visuais](docs/temas.png)

### A folha A4

As etiquetas de todas as fitas marcadas são encaixadas juntas para gastar menos papel. Você escolhe como recortar:

- linha pontilhada em volta, para tesoura;
- marcas de corte com sangria, para estilete e régua;
- sem marca nenhuma, para papel de etiqueta já recortado.

Cada folha leva uma régua de 5 cm para conferir se a impressora não mudou a escala.

![Folha A4 pronta para imprimir](docs/folha-a4.png)

### De onde vêm os dados

O site foi feito para trabalhar junto com o **Acervo** (o catálogo das digitalizações) e o **Catalogar_VHS.bat**, mas também dá para digitar tudo à mão. Ele importa:

- `VHS-0007.acervo.json`: a ficha que o Acervo exporta, com título, data, tipo de gravação e todos os trechos com os tempos;
- `VHS-0007.vhs.json`: a análise que o Catalogar_VHS.bat gera da captura. Os pontos onde a gravação muda viram linhas com o tempo, e é só escrever o que tem em cada um;
- `VHS-0007.json`: o arquivo da pasta de preservação montada pelo .bat;
- o **backup inteiro do Acervo**, para fazer as etiquetas de todas as fitas de uma vez.

O conteúdo da fita é um trecho por linha:

```
0:00:00 Quadrilha da 3ª série | Turma da tia Rosa · Pátio da escola
0:21:52 Barraca de pescaria
1:21:30 Banda Exemplo – Forró do Arquivo (1996) | TV local
```

O que vem depois de ` | ` aparece só no cartão de conteúdo. Se a lista não couber na face, ela termina com "+ N trechos (veja o cartão)".

Para testar sem nada disso, use **Ver exemplo** ou importe [`exemplos/VHS-0042.acervo.json`](exemplos/VHS-0042.acervo.json).

## Encarte de vinil

Cole as letras do álbum:

- os lados vão numa linha só, em caixa alta: `LADO A`, `SIDE ONE`…;
- o nome de cada música vai em caixa alta antes da letra;
- para forçar um título, comece a linha com `#`;
- linhas como `Composição: …` saem em itálico, abaixo do título.

A folha leva **só as letras e os nomes das faixas**, sem cabeçalho nem rodapé, pensada para impressão em **preto e branco**: texto preto puro, fontes comuns embutidas no PDF (saem nítidas em qualquer impressora) e entrelinha sempre igual.

- **Separação das faixas:** cada faixa começa com o nome em negrito, em caixa alta, separada da anterior. O nome pode vir com uma linha em cima (padrão), numa tarja preta ou discreto.
- **Notas entre parênteses:** linhas como `(Instrumental)` saem em itálico.
- **Lados:** os lados (`LADO A`, `LADO B`) não são impressos; servem só para pôr cada lado numa folha, se você quiser.
- **Tamanho e páginas:** as letras seguem de uma coluna para a outra numa folha A4 horizontal. A letra diminui sozinha até caber; se mesmo assim não couber, o resto continua na folha seguinte.
- **Opções:** fonte (sem serifa, serifada ou máquina de escrever), número de colunas, tamanho da letra e numeração das faixas (nenhuma, 1, 2… ou A1, A2…).

![Tela do encarte](docs/tela-encarte.png)

## Para imprimir certo

Na janela de impressão:

- papel **A4**;
- escala **100% / tamanho real** (não "ajustar à página");
- margens **nenhuma**;
- **sem** cabeçalhos e rodapés;
- com os gráficos de fundo ligados.

Antes de recortar, confira a régua de 5 cm com uma régua de verdade. O site mostra esses passos para o seu navegador (Firefox, Chrome ou Edge) na hora de imprimir.

Para as etiquetas, papel adesivo A4 fosco comum serve. Deixe a tinta secar antes de cortar.

### Cuidados com a fita

- **Não arranque nem cubra a etiqueta original** escrita à mão: ela faz parte do documento. Fotografe ou escaneie antes. Se a face estiver ocupada, use a etiqueta de tombo num canto livre.
- A etiqueta tem que ficar **bem colada e dentro do rebaixo**. Uma ponta solta pode enroscar dentro do videocassete.
- Não cubra a janela nem a lingueta. Quebrar a lingueta impede gravar por cima sem querer.

## Publicar

**GitHub Pages:** suba os arquivos para um repositório e, em *Settings → Pages*, escolha a branch `main` e a pasta `/ (root)`.

**Neocities:** envie `index.html`, `estilo.css`, `app.js` e a pasta `fontes` mantendo a estrutura.

O que você digita fica salvo no próprio navegador (`localStorage`). Limpar os dados do site apaga as etiquetas, mas não mexe no Acervo.

## Arquivos

```
index.html     a página
estilo.css     tela, etiquetas (em mm), temas e impressão
app.js         importação, desenho das etiquetas, encaixe na folha, encarte
fontes/        Archivo, Courier Prime, Oswald, Permanent Marker e EB Garamond (SIL OFL)
exemplos/      uma ficha de exemplo para importar
docs/          as imagens deste README
```

O código de barras é Code 128, gerado no próprio site, e dá para ler com qualquer leitor ou app de celular.

## Licença

Código sob a licença MIT (veja `LICENSE`). As fontes têm a própria licença, a SIL Open Font License, com os textos na pasta `fontes`.
