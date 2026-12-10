# Auditoria técnica do CystoReport

Auditoria diagnóstica de 10/12/2026 sobre o commit `ef9e990`, versão 1.11.1, no repositório `laudo-cistoscopia`. Foram considerados os arquivos rastreados, a documentação, o fluxo hospedado e o empacotamento em HTML único. As experiências usaram dados fictícios.

## Resumo executivo

O CystoReport é um aplicativo estático de documentação de cistoscopia diagnóstica, vigilância oncológica e RTU. O navegador mantém o estado do laudo e armazena registros com fotos no IndexedDB. O formulário, a revisão e as saídas em texto, impressão e PDF compartilham o estado global `R`. O backup é criptografado no navegador e a restauração também aceita formatos legados. O service worker mantém uma cópia dos recursos para uso offline.

As prioridades são garantir que cada emissão corresponda a um único paciente e à versão revisada, tratar falhas de persistência antes de informar sucesso e validar integralmente os backups antes de gravá-los. Há uma entrada de dados importados em um contexto de marcação SVG, além de uma dependência PDF em versão afetada por avisos públicos. A auditoria encontrou 7 itens altos, 9 médios, 4 baixos e 1 informativo. Nenhum item foi classificado como crítico com a evidência disponível.

## Severidade alta

### AUD-01 — Emissão concorrente pode trocar a identidade do PDF
- **Categoria / confiança / evidência** — Concorrência e integridade. Alta. Comprovado para o nome do arquivo em teste isolado. A mistura do conteúdo é um risco demonstrado pelas leituras de estado no código.
- **Local** — [index.html, emissão](index.html#L1061), [PDF](index.html#L1085), [anexos e rodapé](index.html#L1138), [troca de laudo](index.html#L1241).
- **Problema e impacto** — A revisão antecede esperas assíncronas que não fixam o laudo. O PDF consulta `R` após carregar o logo ou dimensionar imagens, e o nome é calculado após a geração. Pode haver conteúdo ou nome de outro paciente no documento emitido.
- **Correção e risco** — Capturar a versão revisada, idioma e configurações e passá-los à emissão, usando a mesma versão no corpo, anexos, status e nome. Revalidar a versão no ato de finalizar. Risco médio de divergência entre canais durante a mudança.
- **Validação** — O teste Node com gerador simulado reteve conteúdo A, alternou para B durante a espera e observou `B.pdf`. Em navegador, usar dois laudos fictícios e atrasar o processamento de anexos para conferir todas as páginas e o nome.

### AUD-02 — Anexos assíncronos podem alterar laudo já finalizado
- **Categoria / confiança / evidência** — Concorrência e integridade. Alta. Mudança de categoria comprovada em teste isolado. Alteração após finalização inferida do fluxo.
- **Local** — [index.html, seleção](index.html#L826), [processamento](index.html#L851), [finalização](index.html#L1066).
- **Problema e impacto** — `addFiles` lê `photoKind` após o processamento e consulta `R.photos` a cada iteração. Na mesma iteração, o JavaScript captura o array antes do `await`; em um lote, iterações posteriores podem capturar outro laudo. O fim da operação chama `changed` sobre o laudo então ativo, e a operação pendente pode alterar um registro já finalizado.
- **Correção e risco** — Fixar ID, categoria e revisão ao iniciar o lote e confirmar destino e estado editável antes de aplicar. Integrar o estado de anexos pendentes à revisão. Risco médio de descarte inadvertido de anexos se o resultado de cancelamento ficar implícito.
- **Validação** — O teste Node atrasou a conversão e mudou a categoria, confirmando a classificação incorreta. Em navegador, cobrir troca de laudo durante lote e finalização com processamento pendente.

### AUD-03 — Restauração aceita estrutura inválida e confirma falhas de gravação
- **Categoria / confiança / evidência** — Consistência, validação e tratamento de erros. Alta. Confirmado por inspeção.
- **Local** — [index.html, escrita](index.html#L498), [normalização](index.html#L521), [restauração](index.html#L1264).
- **Problema e impacto** — A importação aceita qualquer array ou propriedade `laudos` em array e testa somente a presença de `id` e `d`. Valores incompatíveis em modo ou coleções podem ser persistidos e quebrar histórico ou emissão. O contador avança mesmo se `store.put` retorna falso. Escritas individuais permitem restauração parcial. IDs repetidos no lote continuam sendo comparados ao estado anterior à importação.
- **Correção e risco** — Validar e migrar formatos suportados em memória, deduplicar, comparar revisões dentro da transação e reportar somente resultados efetivamente confirmados. Risco médio de rejeitar backups legados sem fixtures representativas.
- **Validação** — Usar fixtures legadas e atuais com estrutura correta, simular erro de quota e testar IDs duplicados com datas fora de ordem. Conferir relatório de importação e registros após recarregar.

### AUD-04 — Coordenadas importadas chegam à marcação SVG sem validação
- **Categoria / confiança / evidência** — Segurança de entrada e privacidade. Alta para o fluxo de dados, exploração em navegador não testada.
- **Local** — [index.html, importação](index.html#L1269), [posição de marcador](index.html#L731), [SVG e inserção](index.html#L737), [impressão](index.html#L1179).
- **Problema e impacto** — `markerPositions` aceita qualquer array em `pos`; os elementos são interpolados em atributos e inseridos via `innerHTML`. Um backup fora do esquema pode introduzir marcação persistente no mapa. A quebra da fronteira de confiança expõe os laudos do mesmo contexto a risco de acesso ou alteração.
- **Correção e risco** — Validar tuplas de dois números finitos dentro do mapa, usar APIs DOM para construir os elementos e aplicar o mesmo contrato a registros já salvos. Risco baixo de perder posições antigas fora da faixa; preservar a localização textual.
- **Validação** — Testar rejeição ou normalização de coordenadas ausentes, textuais e fora da faixa com fixtures inofensivas; verificar que o DOM contém somente a estrutura prevista.

### AUD-05 — Salvamento e finalização podem prosseguir sem persistência
- **Categoria / confiança / evidência** — Integridade e tratamento de erros. Alta. Confirmado por inspeção.
- **Local** — [index.html, IndexedDB](index.html#L494), [save e flush](index.html#L863), [emissão](index.html#L1061), [exclusão](index.html#L1240).
- **Problema e impacto** — O sucesso de `put` é decidido no evento da requisição, antes de confirmar a transação. `flush` descarta o resultado e o fluxo pode emitir como final após uma gravação malsucedida. A exclusão resolve tanto em sucesso como em erro. Com IndexedDB aberto, um histórico lido com sucesso também ignora a cópia em memória de uma escrita falha.
- **Correção e risco** — Resolver no commit da transação, propagar o resultado a emissão, exclusão e navegação e manter o rascunho recuperável em falhas. Risco médio de interromper uso privado/offline se o modo volátil não for explicitamente tratado.
- **Validação** — Simular abortos de transação, quota esgotada e indisponibilidade de IndexedDB. Conferir indicação de falha, registro ativo, status emitido e reabertura após recarga.

### AUD-06 — jsPDF vendorizado em versão com vulnerabilidades conhecidas
- **Categoria / confiança / evidência** — Dependências e disponibilidade. Alta para a versão afetada, média para a exposição concreta por tipo de imagem.
- **Local** — [jspdf.umd.min.js](jspdf.umd.min.js#L4), [index.html, entrada das imagens](index.html#L1140), [importação](index.html#L1269).
- **Problema e impacto** — O bundle 2.5.1 está em faixas afetadas por avisos de DoS em `addImage`. O carregamento normal reencoda JPEG, porém o backup restaura `photos.src` sem passar por essa etapa. O aviso de inclusão de arquivos do build Node e os de APIs sem chamada no aplicativo ficam fora da evidência de exposição direta.
- **Correção e risco** — Atualizar para uma versão suportada que contemple os avisos aplicáveis, registrar origem e integridade do arquivo vendorizado e restringir imagens importadas a formatos e dimensões aceitos. Risco médio de regressão em layout, caracteres e imagens.
- **Validação** — Conferir a versão declarada e comparar PDFs fictícios antes e depois em todos os idiomas e layouts, incluindo backups legados. [CVE-2025-29907](https://github.com/advisories/GHSA-w532-jxjh-hjhj) · [CVE-2025-57810](https://github.com/advisories/GHSA-8mvj-3j78-4qmw) · [Avisos do mantenedor](https://github.com/parallax/jsPDF/security)

### AUD-07 — PDF pode cortar texto clínico longo
- **Categoria / confiança / evidência** — Integridade do documento. Alta. Confirmado na lógica de paginação; saída visual não verificada.
- **Local** — [index.html, quebra de página](index.html#L1093), [legenda e campos de texto](index.html#L1120).
- **Problema e impacto** — `ensure` só abre uma página antes de desenhar o bloco inteiro. Uma conclusão ou observação com altura maior que uma página continua fora da área de conteúdo. A nota do mapa também é desenhada após uma possível mudança de página da legenda, usando a coordenada da página original.
- **Correção e risco** — Paginar por grupos de linhas e associar explicitamente a nota à página do mapa. Risco médio de regressão em títulos, rodapé e espaçamento.
- **Validação** — Gerar laudo fictício com conclusão de 100 linhas e dezenas de lesões. Conferir primeira e última linha, nota do mapa, rodapés e ordem das páginas.

## Severidade média

### AUD-08 — Histórico favorece sobrescrita entre abas
- **Categoria / confiança / evidência** — Concorrência. Alta para a ausência de controle; risco de uso simultâneo.
- **Local** — [index.html](index.html#L865) e [carga](index.html#L1241).
- **Evidência e impacto** — Cada aba mantém um snapshot próprio e persiste por ID sem verificar revisão. Uma edição antiga pode sobrescrever dados ou o estado finalizado em outra aba.
- **Correção e risco** — Comparar revisão em uma transação e sinalizar conflito antes de gravar. Risco médio em reabertura e importação. **Validação** — Editar o mesmo laudo fictício em duas abas, finalizar em uma e salvar alterações na outra.

### AUD-09 — O bloqueio por PIN cobre a tela, mas não todo o fluxo de interação
- **Categoria / confiança / evidência** — Privacidade e acessibilidade. Alta para ausência de isolamento; confirmação visual pendente.
- **Local** — [index.html, CSS de impressão](index.html#L248), [dados no DOM de impressão](index.html#L1175), [bloqueio](index.html#L1315).
- **Evidência e impacto** — O bloqueio mostra um overlay sem tornar o conteúdo subjacente inerte. A impressão mantém o último laudo montado no DOM e oculta o overlay nas regras de impressão. Há risco de acesso casual via teclado ou visualização de impressão após o bloqueio.
- **Correção e risco** — Isolar foco e ações no estado bloqueado, limpar a área de impressão ao terminar e impedir que o CSS a revele enquanto bloqueado. Risco baixo a médio em navegadores móveis. **Validação** — Imprimir laudo fictício, aguardar bloqueio e verificar navegação por Tab e prévia de impressão.

### AUD-10 — Idade automática usa a data atual, e não a data do exame
- **Categoria / confiança / evidência** — Lógica e qualidade dos dados. Alta. Confirmado por inspeção.
- **Local** — [index.html, preenchimento](index.html#L596), [cálculo](index.html#L633), [saída](index.html#L919).
- **Evidência e impacto** — A idade usa o relógio do dispositivo; alterar a data do exame ou limpar o nascimento não atualiza o resultado. Laudos retrospectivos podem conter idade incorreta.
- **Correção e risco** — Calcular pela data do exame e distinguir valores automáticos de manuais. Risco médio para dados históricos e preenchimento manual. **Validação** — Usar data de exame anterior ao último aniversário; depois alterar data, corrigir e apagar nascimento.

### AUD-11 — Quantidade tumoral pode passar na validação e ser contada de outro modo
- **Categoria / confiança / evidência** — Lógica numérica. Alta. Confirmado em Node.
- **Local** — [index.html, parsers](index.html#L614), [consumidor do checklist](index.html#L1038), [CSV](index.html#L1279).
- **Evidência e impacto** — A validação usa `parseFloat` e a contagem usa `parseInt`. O teste confirmou que `1e1` passa como inteiro 10 e conta como 1. O parser permissivo também pode aceitar sufixos em dados importados.
- **Correção e risco** — Usar parser estrito único para validar e consumir a quantidade, com política explícita para representações legadas. Risco baixo a médio para backups. **Validação** — Cobrir notação exponencial, decimais, vírgula, limites e strings incompletas em checklist, PDF e CSV.

### AUD-12 — Conclusão desatualizada e regra de normalidade têm lacunas
- **Categoria / confiança / evidência** — Consistência clínica do software. Alta. Confirmado por inspeção do contrato documentado.
- **Local** — [README, segurança clínica](README.md#L24), [index.html, texto da lesão](index.html#L897), [assinatura e comparação](index.html#L975).
- **Evidência e impacto** — A observação da lesão entra no texto gerado e é excluída da assinatura de achados. A presença exclusiva de cicatriz em exame descrito como normal gera pendência, enquanto a documentação anuncia bloqueio para qualquer achado alterado. O classificador por expressões regulares cobre um conjunto limitado de formulações.
- **Correção e risco** — Incluir campos efetivamente consumidos na assinatura e formalizar com o responsável do produto quais achados são impeditivos. Risco médio de alertas retroativos ou bloqueios indevidos. **Validação** — Cobrir edição de observação após gerar conclusão e casos de cicatriz isolada nos três idiomas.

### AUD-13 — Atualização offline pode apagar caches alheios e misturar versões
- **Categoria / confiança / evidência** — PWA, disponibilidade e isolamento. Alta para o código; efeito depende da hospedagem e do ciclo do navegador.
- **Local** — [sw.js](sw.js#L1), [registro](index.html#L1341), [build offline](tools/build-offline.py#L16).
- **Evidência e impacto** — A ativação apaga qualquer cache da origem cujo nome seja diferente do atual. O fetch aceita todo GET, grava respostas bem-sucedidas de mesma origem e não vincula a escrita ao ciclo do evento. HTML e traduções podem ser revalidados em momentos distintos. Resposta HTTP com erro também passa direto, mesmo com cache.
- **Correção e risco** — Restringir limpeza ao prefixo do aplicativo, limitar URLs e vincular as gravações ao evento. Versionar os recursos de uma mesma distribuição e definir fallback de navegação. Risco médio de bloquear atualização de instalações antigas. **Validação** — Simular dois aplicativos de mesma origem, interrupção de rede, 404 e atualização durante navegação.

### AUD-14 — CSV tem risco de reidentificação e validação insuficiente das células
- **Categoria / confiança / evidência** — Privacidade e segurança de exportação. Alta para colunas e caminho de dados; efeitos dependem do conjunto e da planilha.
- **Local** — [README, privacidade](README.md#L42), [index.html](index.html#L1274).
- **Evidência e impacto** — O CSV combina mês, idade exata, sexo e características do exame. Isso evita identificadores diretos, mas pode distinguir pessoas em grupos pequenos. Valores importados passam às células sem validação de enumeração e o escape implementado é de delimitadores; ele não trata a interpretação de fórmulas em planilhas.
- **Correção e risco** — Definir estratégia de minimização conforme o uso pretendido, validar campos por esquema e neutralizar interpretação de fórmulas nos dados textuais. Risco médio de afetar séries anteriores e tipos de célula. **Validação** — Verificar unicidade em dados sintéticos e testar tipos de célula em planilhas de destino.

### AUD-15 — Busca carrega todos os anexos e a edição reserializa fotos
- **Categoria / confiança / evidência** — Desempenho. Alta para o caminho de execução; impacto sem benchmark.
- **Local** — [index.html, getAll](index.html#L499), [autosave](index.html#L866), [histórico e busca](index.html#L1234).
- **Evidência e impacto** — Cada tecla busca e clona todos os registros completos, ordena e recria a lista. O autosave aplica JSON round-trip a um laudo que inclui imagens em base64, além do clone feito pelo IndexedDB. Pode elevar uso de memória e latência em celulares com histórico grande.
- **Correção e risco** — Medir primeiro. Separar resumo de listagem e adiar leitura de fotos para quando necessárias. Risco médio a alto se exigir migração de armazenamento. **Validação** — Medir busca e autosave com históricos sintéticos de 50, 250 e 1.000 registros e comparar memória e tempo de interação.

### AUD-16 — Fluxos de erro podem terminar em silêncio ou em falso sucesso
- **Categoria / confiança / evidência** — Tratamento de erros. Alta. Confirmado por inspeção.
- **Local** — [index.html, fotos](index.html#L851), [emissão](index.html#L1067), [criptografia](index.html#L1262), [diálogo assíncrono](index.html#L1329).
- **Evidência e impacto** — Mesmo se todas as fotos falharem, a mensagem final informa anexo realizado. Exceções dentro de `img.onload` não rejeitam automaticamente a Promise de `shrink`. PDF e backup podem rejeitar sem mensagem específica. Verificações de diálogo pendentes ainda podem resolver depois do cancelamento ou substituição.
- **Correção e risco** — Contabilizar sucessos reais, rejeitar e liberar recursos de imagem em todas as saídas e proteger ações assíncronas contra reentrada/cancelamento. Risco baixo a médio de mudanças no fluxo de captura. **Validação** — Usar arquivo de imagem inválido, falhas simuladas de canvas, PDF e WebCrypto, e cancelar enquanto há verificação pendente.

## Severidade baixa

### AUD-17 — Estado escrito e símbolos sem consumidor
- **Categoria / confiança / evidência** — Código morto. Alta para o código rastreado.
- **Local** — [index.html, SEC_OF](index.html#L484), [ramo de data](index.html#L572), [reopenedAt](index.html#L702), [finalSig](index.html#L1066).
- **Evidência e impacto** — `SEC_OF` tem somente declaração; o preenchimento de nascimento após o retorno para `dateControl` é inalcançável para o esquema atual. `finalSig` e `reopenedAt` têm escrita sem leitura funcional local e podem integrar o backup. Esses campos podem sugerir uma trilha de integridade que o aplicativo não verifica.
- **Correção e risco** — Remover símbolo e ramificação mortos; confirmar consumidores externos antes de mudar campos serializados. Risco baixo no aplicativo, indeterminado em consumidores externos. **Validação** — Repetir busca incluindo empacotador e documentação, e restaurar backups legados após qualquer remoção.

### AUD-18 — Configuração e documentação divergem
- **Categoria / confiança / evidência** — Configuração e documentação. Alta.
- **Local** — [README](README.md#L11), [flag de frascos](index.html#L546), [fontes externas](index.html#L15), [empacotador](tools/build-offline.py#L16), [mapa de origem](jspdf.umd.min.js#L398).
- **Evidência e impacto** — Frascos aparecem como recurso geral no README, mas a criação está desativada por padrão; registros existentes ainda podem exibi-los. O HTML único mantém links ao Google Fonts, embora os scripts sejam incorporados. O bundle referencia um sourcemap ausente, com impacto de depuração.
- **Correção e risco** — Documentar a flag e o comportamento legado, remover a dependência externa do HTML único ou embutir fontes se justificado, e tratar a referência ao sourcemap junto à atualização do bundle. Risco baixo de alteração tipográfica. **Validação** — Gerar o HTML e conferir as dependências de rede; abrir laudo antigo com frascos.

### AUD-19 — Diálogo e histórico têm lacunas de navegação por teclado
- **Categoria / confiança / evidência** — Acessibilidade. Alta para a implementação; experiência em tecnologias assistivas não testada.
- **Local** — [index.html, diálogo](index.html#L311), [itens de histórico](index.html#L1238), [controle de foco](index.html#L1325).
- **Evidência e impacto** — O diálogo posiciona o foco ao abrir, sem restaurá-lo ao fechar ou mantê-lo no modal durante Tab. A linha de histórico simula botão, contém um botão de exclusão e responde apenas a Enter, cujo evento pode propagar a partir do botão interno.
- **Correção e risco** — Usar controles nativos separados para abrir e excluir e implementar ciclo/restauração de foco. Risco baixo a médio em teclado móvel. **Validação** — Conferir Tab, Shift+Tab, Escape, Espaço e Enter nos dois controles, incluindo foco após fechar diálogo.

### AUD-20 — Regras e traduções fortemente acopladas ao estado global
- **Categoria / confiança / evidência** — Arquitetura, duplicação e manutenção. Alta para a estrutura; melhoria recomendada.
- **Local** — [index.html, validador e formulário](index.html#L543), [renderização de mapa](index.html#L737), [PDF do mapa](index.html#L1072), [CSV](index.html#L1279), [traduções](i18n.js).
- **Evidência e impacto** — Visibilidade e regras já são compartilhadas, mas o CSV troca temporariamente o estado global para reutilizá-las, sem restauração garantida por `finally`. Impressão e PDF têm renderizadores necessários aos formatos e repetem regras de mapa e legenda cuja divergência precisa ser testada. Textos em português servem também de chave de tradução, aumentando a chance de fallback ao ajustar a redação.
- **Correção e risco** — Extrair primeiro funções puras que recebam o laudo explicitamente, reaproveitar o modelo do mapa e checar traduções por paridade de placeholders. Risco médio de alterar ordem e conteúdo de saídas se houver refatoração ampla. **Validação** — Comparar snapshots semânticos em PT/EN/ES e simular erro na exportação, conferindo que o laudo ativo permanece intacto.

## Informativa

### AUD-21 — Ausência de verificações automatizadas no snapshot
- **Categoria / confiança / evidência** — Testes e configuração. Alta. A árvore rastreada não contém suíte, configuração de lint ou tipos, workflow de CI ou manifesto de pacotes.
- **Local** — [README, estrutura e build](README.md#L62), [tools/build-offline.py](tools/build-offline.py), [index.html](index.html#L1335).
- **Impacto** — Regras clínicas do software, migração, PDF, traduções e funcionamento offline dependem de verificação manual. jsPDF é necessário à função de emissão. Não foi identificada outra dependência vendorizada diretamente; fontes externas e integração opcional com visualizador são caminhos de execução, não imports mortos.
- **Correção e risco** — Priorizar testes de regressão dos itens altos, adicionar análise estática de JS inline e verificar o HTML offline em CI. Risco baixo se testes empregarem exclusivamente dados fictícios. **Validação** — Provocar falhas controladas em fixtures de regressão e verificar que os testes as detectam.

## Verificações executadas

| Verificação | Resultado |
| --- | --- |
| Inventário Git, histórico recente, instruções locais e documentação | Snapshot `ef9e990`, sem alterações locais observadas no início. Inspecionados os pontos de entrada e vínculos do manifesto, service worker, ícones, tradução, biblioteca, licença e empacotador. |
| Sintaxe JavaScript, Node 22.19.0 | Scripts de entrada e do bundle offline analisados com `vm.Script`, além dos arquivos JavaScript independentes. |
| Build, Python 3.11.5 | HTML de aproximadamente 584 KB gerado em pasta temporária. Três scripts incorporados, registro do SW e link do manifesto removidos; os links de fontes externas permanecem. Uma asserção preliminar buscava texto bruto e encontrou uma string dentro da biblioteca. A checagem posterior inspecionou as tags e passou. |
| Manifesto, ícones e pré-cache | JSON legível, dimensões PNG declaradas correspondentes, todos os caminhos listados no pré-cache existentes. |
| Emissão mínima do jsPDF | Documento fictício gerado em memória com cabeçalho PDF. Este teste não reproduz o layout completo do aplicativo. |
| Testes diagnósticos isolados | Confirmados o nome divergente após troca de estado na emissão simulada, a mudança de categoria durante o processamento de foto e a inconsistência de contagem em notação exponencial. |
| Consultas de segurança | Avisos públicos do mantenedor e GitHub Advisory Database para o jsPDF; análise de alcance por pontos de chamada. |
| Suíte, lint e tipos | Sem configuração ou comandos próprios no snapshot. A checagem de sintaxe é parcial e não substitui essas verificações. |

## Plano priorizado

| Ordem | Itens | Esforço | Dependências e controle de regressão |
| --- | --- | --- | --- |
| 1 | AUD-01, 02, 05 e 08 | Alto | Fixar a versão do laudo no fluxo de emissão e confirmar persistência. Exercitar troca de paciente, edição em duas abas, falhas de quota e reabertura. |
| 2 | AUD-03, 04 e 06 | Médio a alto | Validar esquema e mídia com fixtures atuais e legadas. Atualizar a biblioteca com comparação de PDFs. Pode avançar em paralelo à etapa 1. |
| 3 | AUD-07, 10, 11, 12 e 16 | Médio | Corrigir paginação e regras demonstradas. Submeter a matriz de normalidade à decisão do responsável pelo produto e fixá-la com testes. |
| 4 | AUD-09, 13, 14 e 15 | Variável | Validar PIN e PWA em navegadores reais, decidir o contrato do CSV e medir desempenho antes de optar por migração. |
| 5 | AUD-17 a 21 | Baixo a médio | Adotar testes de regressão de AUD-21 já nas primeiras etapas. Fazer remoções e simplificações incrementais depois de proteger os fluxos existentes. |

## Limitações

A auditoria se restringe ao snapshot local. Não foram acessados o aplicativo hospedado, a configuração de produção ou dados reais de pacientes. Não houve execução funcional em navegador, de modo que layout e acessibilidade, ciclo real do service worker, persistência sob quota, Web Share, clipboard, compatibilidade entre navegadores e impressão continuam sem validação ponta a ponta. Não houve benchmark em dispositivo real. Os testes isolados não substituem essa cobertura. A avaliação clínica limitou-se à consistência entre documentação, regras implementadas e dados exibidos. A análise da biblioteca minificada se concentrou nas APIs chamadas e nos avisos públicos. Nenhuma correção foi aplicada.
