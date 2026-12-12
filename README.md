# Controle de Entregas — Tractor Parts

Aplicativo web progressivo (PWA) para publicar no GitHub Pages.

## Publicar no GitHub
1. Extraia o ZIP.
2. Envie **todo o conteúdo** para a raiz do repositório GitHub (incluindo `index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, `sw.js` e a pasta `assets`).
3. No repositório, abra **Settings > Pages**.
4. Em Build and deployment, selecione **Deploy from a branch**, branch `main` e pasta `/ (root)`.
5. Salve e aguarde a publicação.

## Atualização após esta correção
- Envie novamente todos os arquivos e a pasta `assets` para a raiz do repositório, substituindo os antigos.
- A nova versão do service worker usa cache `v2` e remove o cache antigo automaticamente.
- Se o iPhone continuar mostrando a versão antiga, feche o app instalado, abra o endereço no Safari, atualize a página e use Compartilhar > Adicionar à Tela de Início novamente.

## Instalar no celular
- Android/Chrome: abra o endereço publicado e use a opção de instalar.
- iPhone/Safari: abra o endereço, toque em Compartilhar e escolha **Adicionar à Tela de Início**.

## Recursos incluídos
- Cadastro, edição, pesquisa e exclusão de clientes.
- Abertura do endereço do cliente no Google Maps.
- Seleção de múltiplos clientes para uma rota.
- Sequenciamento aproximado por proximidade quando todos os clientes selecionados têm coordenadas GPS.
- Rota com ponto de partida informado e retorno ao ponto de partida no planejamento operacional.
- KM inicial obrigatório; na primeira utilização é solicitado o KM atual.
- KM inicial das próximas rotas preenchido pelo último KM final registrado.
- KM final obrigatório, com validação para não ser inferior ao KM inicial.
- Histórico de rotas, horários, clientes e quilometragem.
- Armazenamento local no navegador/dispositivo.

## Limitações importantes desta primeira versão
- Os dados ficam armazenados localmente no navegador/dispositivo. **Ainda não há sincronização entre aparelhos nem backup em nuvem.** Para uso em vários dispositivos, será necessário configurar um banco de dados (por exemplo, Supabase) e autenticação.
- A sequência de paradas é uma otimização aproximada em linha reta (vizinho mais próximo) e não considera trânsito, mão única, restrições de veículos ou tempos reais de percurso. A navegação individual abre o Google Maps.
- Para otimização viária profissional com trânsito e retorno calculado, será necessária integração com serviço de rotas (Google Routes API ou equivalente), incluindo chave e configuração de faturamento.
- A identidade visual contém um monograma provisório “TP”. Substitua pelos arquivos oficiais da marca quando a logo original for fornecida.
- O endereço inicial é usado como referência operacional; para cálculo preciso da sequência a partir dele, é necessário geocodificá-lo por uma API de mapas.

Não coloque chaves privadas ou `service_role` em arquivos públicos do GitHub.
