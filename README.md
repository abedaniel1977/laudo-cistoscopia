# CystoReport · Laudo de cistoscopia

Aplicativo web para documentar cistoscopia e RTU de bexiga no celular ou no computador.

## Recursos

- Tela inicial com três modalidades: **Cistoscopia diagnóstica**, **Vigilância oncológica** e **RTU de bexiga**. Cada uma mostra só os campos pertinentes; a modalidade pode ser trocada depois pelo botão no topo.
- Ficha estruturada: identificação, indicação, antecedentes oncológicos (última RTU com tempo decorrido, BCG e outras terapias intravesicais), comparação com o exame anterior, procedimento, uretra, próstata e colo vesical, bexiga (cicatrizes de ressecção, suspeita de CIS e localização), lesões, meatos, conclusão e conduta.
- **Mapa vesical** anatômico: toque no ponto da lesão para numerá-la; meatos (MD/ME), trígono e colo identificados; relação da lesão com o meato. O mapa sai no PDF ao lado da lista de lesões, e cada foto endoscópica pode ser ligada a uma lesão. Ao remover lesões (uma a uma, por “Sem lesões vegetantes” ou por “Substituir tudo”), os vínculos das fotos são renumerados ou desfeitos; as fotos são mantidas.
- **Checklist de RTU** (MSKCC, Herr e Anderson) integrado às lesões: número, tamanho, morfologia, tipo e desenho são preenchidos a partir do mapa, sem sobrescrever o que foi marcado à mão. Se o tamanho do maior tumor no checklist divergir do maior diâmetro registrado no mapa, o app alerta nas duas seções e oferece usar a medida do mapa; faixa de tamanho diferente impede a finalização, medida diferente na mesma faixa vira pendência. Inclui ressecção em bloco com alça ou laser, resultado do bimanual, estadiamento cTx (indeterminado) e muscular própria no anatomopatológico, separada da visualização intraoperatória do detrusor.
- **Frascos para anatomopatológico** ficam disponíveis para consulta em laudos que já têm frascos registrados. A criação de novos frascos está desativada.

## Idiomas (International Edition)

- Português, inglês e espanhol, escolhidos na tela inicial (PT / EN / ES) ou em Configurações. O idioma fica salvo no aparelho; na primeira abertura segue o idioma do navegador (português quando não for inglês nem espanhol).
- A tradução cobre a interface, a conclusão automática, o texto copiado, o PDF, a impressão e a identificação profissional (CRM/RQE em português; *medical license* / *specialist registration* em inglês; matrícula / registro de especialista em espanhol).
- Terminologia urológica padronizada: TURBT, *BCG-unresponsive disease*, *urine cytology* e categorias de Paris, *ureteral orifice*, *exophytic lesion* etc.
- Datas em dd/mm/aaaa (PT, ES) e "28 Nov 2026" em inglês; decimais com vírgula (PT, ES) e ponto (EN).
- Os valores gravados nos laudos continuam sendo os códigos internos em português, independentes do idioma: um laudo feito em um idioma abre e é emitido em qualquer outro, e o CSV mantém os mesmos nomes de colunas e valores.
- Textos livres (observações, conclusão já escrita, frascos) não são traduzidos: ficam como foram digitados.

## Segurança clínica

- Conclusão automática diferencia exame normal de **registro incompleto**: campos essenciais em branco nunca geram "sem alterações".
- "Preencher achados normais" pede confirmação antes de substituir lesões ou achados já registrados, com a opção de preencher só os campos vazios.
- Aviso quando a conclusão fica **desatualizada** ou **incompatível** com os achados.
- **Revisão obrigatória** antes de gerar PDF, imprimir ou copiar, com lista de pendências. É possível emitir um exame justificadamente incompleto, marcando que as pendências foram revisadas.
- A emissão definitiva (finalizar) exige nome do paciente, data do exame, médico responsável, CRM e conclusão; sem eles, só como rascunho.
- **Validação numérica**: números negativos, não inteiros ou fora de faixa plausível (número de tumores, diâmetro, idade, capacidade vesical, instilações, calibre etc.) são sinalizados no próprio campo.
- **Tipo de conclusão × achados**: conclusão de exame normal (“cistoscopia normal”, “sem alterações”) não admite nenhum achado alterado; “sem evidência de recidiva” admite cicatriz de RTU e achados não oncológicos (trabeculação, estenose etc.), mas não lesão suspeita, CIS ou recidiva. As incompatibilidades impedem a finalização.
- **Contradições clínicas objetivas** (valores numéricos inválidos, conclusão de exame normal com lesões ou achados alterados, datas incoerentes, meato não identificado com ejaculação descrita, checklist de RTU incompatível com o mapa) **impedem a finalização**; pendências justificáveis podem ser aceitas na revisão.
- Status **rascunho / finalizado**: o laudo finalizado fica bloqueado para edição até ser reaberto; o PDF de rascunho sai marcado como tal.
- Salvamento automático, com gravação imediata antes de trocar de paciente, abrir a lista ou sair do app.

## PDF

- Cabeçalho personalizável (instituição, linha secundária e logo) em Laudos > Configurações.
- Identificação do paciente, status e numeração em todas as páginas; nomes longos quebram linha.
- Fotos endoscópicas com 1, 2 ou 4 por página.

## Privacidade (LGPD)

Os laudos ficam salvos apenas no navegador do aparelho em que foram digitados (IndexedDB). Nenhum dado de paciente é enviado a servidor algum, nem a este repositório.

- **Backup sempre criptografado**: a exportação exige senha (AES-256-GCM, chave PBKDF2-SHA256); não há mais exportação sem senha. Sem a senha não há como recuperar o conteúdo. Backups antigos sem senha ainda podem ser restaurados. Ao restaurar, laudos mais recentes já existentes no aparelho são mantidos.
- **Bloqueio por PIN e inatividade** (Configurações): impede o acesso casual ao app. Não criptografa os dados do navegador; use também o bloqueio de tela do aparelho.
- **CSV anonimizado**: colunas e valores fixos em português, qualquer que seja o idioma da interface (com a coluna `idioma_laudo`). Exporta indicadores (modalidade, número total de tumores, regiões acometidas, cicatrizes de RTU, maior dimensão tumoral, suspeita de CIS, checklist de RTU, pendências, versão do app etc.; uso do botão "Preencher achados normais": modo, número de usos, campos preenchidos por ele e quantos foram alterados depois) sem nome, prontuário, data de nascimento, local ou médico, para auditoria de qualidade e pesquisa.
- O navegador não deve ser o único repositório: o laudo finalizado deve ser incorporado ao prontuário institucional.

## Sobre o CystoReport

Na tela inicial (cartão "Sobre o CystoReport") e na lista de laudos (botão "Sobre"), nos três idiomas:

- Desenvolvedor: Daniel K. Abe, MD, PhD, e versão do app.
- Declaração de responsabilidade médica: a revisão e a responsabilidade pelo laudo são do médico que realizou o exame.
- Referências científicas e diretrizes usadas nos campos do app (EAU NMIBC 2024, grupos de risco EAU 2021, AUA/SUO 2024, definição de BCG-unresponsive do IBCG, checklist de RTU do MSKCC, Paris System 2ª ed., AJCC 8ª ed.).
- Política de privacidade e termos de utilização.
- Contato para sugestões e relatos de erros (Issues do GitHub; `CONTACT_EMAIL` em `index.html` mostra também um e-mail, se preenchido).

Os textos ficam em `i18n.js` (`CR_ABOUT` e `CR_ABOUT_REFS`).

## Como usar

- Online: https://abedaniel1977.github.io/laudo-cistoscopia/
- Instalar no celular: abra o endereço no Chrome (Android) ou Safari (iPhone) e escolha "Adicionar à tela inicial".
- Arquivo único offline: `python3 tools/build-offline.py` gera `laudo-cistoscopia-offline.html`.

## Estrutura

- `index.html`: o app inteiro (HTML, CSS e JavaScript).
- `i18n.js`: traduções (chave em português, valores em inglês e espanhol).
- `jspdf.umd.min.js`: jsPDF 4.2.1 (MIT), arquivo `dist/jspdf.umd.min.js` da [distribuição oficial](https://registry.npmjs.org/jspdf/-/jspdf-4.2.1.tgz). SHA-256 do arquivo vendorizado: `e6551fcdc32f09d6853b2c5126d18d01d9447e0da618a41a11ebeee0f6c20d54`.
- `sw.js` e `manifest.webmanifest`: funcionamento offline e instalação.
- `tools/build-offline.py`: gera a versão offline em arquivo único.
- `LICENSE`: aviso de direitos autorais.

## Direitos autorais

CystoReport — Copyright © 2026 Daniel Kanda Abe. Todos os direitos reservados.

São proibidas a reprodução, a modificação, a redistribuição ou a exploração comercial não autorizadas deste software, exceto quando expressamente autorizadas pelo titular dos direitos autorais ou permitidas pela legislação aplicável. Ver `LICENSE`. A biblioteca jsPDF mantém a própria licença MIT.
