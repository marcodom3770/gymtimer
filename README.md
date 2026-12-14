# 🏋️ Marcodom GYM

App de treino completo (PWA) — funciona no navegador, pode ser instalado no celular e roda offline.

**Versão 5.1.0** · Desenvolvido por Marcos Roberto

---

## ✨ Funcionalidades

| Módulo | O que faz |
|---|---|
| ⚡ **Treino Livre** | Cronômetro de descanso para Musculação, Cardio e HIIT, com metas de séries, ajuste de ±15s, "pular descanso", histórico de descansos e resumo com calorias estimadas |
| 📅 **Rotina Semanal** | Exercícios por dia da semana, descanso individual por exercício, reordenar (▲▼), copiar/mover entre dias, desfazer exclusão e tempo estimado do treino |
| 🤖 **Personal IA** | Monta plano de treino por objetivo, nível, local e equipamentos (IA online + motor local offline), execução guiada por voz, chat com o *Coach Marcodom* e importação direta para a rotina |
| 🥗 **Dieta & Hidratação** | IMC, peso ideal, calorias (Mifflin-St Jeor), macros, guia alimentar por objetivo e contador de copos com tamanho configurável |
| 📆 **Agenda & Estatísticas** | Calendário com treinos completos/parciais/dias de descanso, detalhes de cada dia, marcação manual, sequência atual, recorde, gráfico dos últimos 7 dias e totais do mês |
| 🎵 **Player de Músicas** | Arquivos/pastas do aparelho, rádios online, equalizador, crossfade e mini-player; a música abaixa sozinha quando a voz fala |
| 📈 **Cargas & Progressão** | Registro de kg × reps em cada série (toque ou voz: "fiz 10 com 40 quilos"), **sugestão automática de progressão** (dupla progressão: bateu o topo da faixa em todas as séries → sobe a carga), recordes com 1RM estimado e tela **Evolução** com gráfico por exercício e **volume semanal por músculo** |
| 🧠 **Check-in de prontidão** | 10 segundos antes do treino (sono, energia, dor, estresse) — o app ajusta o treino do dia: dia forte, normal ou leve (menos séries e mais descanso). Coisa que quase nenhum app de academia faz |
| 🔄 **Aparelho ocupado** | Um toque mostra exercícios substitutos que trabalham o mesmo músculo, com o equipamento que estiver livre |
| 🧰 **Ferramentas** | Calculadora de anilhas (com desenho da barra), 1RM com tabela de % e séries de aquecimento automáticas |
| 👤 **Conta Google & perfis** | Entrar com Google: dados salvos no **seu Google Drive** (pasta oculta do app) e sincronizados entre celular e PC. Vários perfis no mesmo aparelho (família, alunos) |
| 🗣️ **Voz** | Narração motivacional (Google/nativa/bipe) com volume, velocidade e tom ajustáveis |

## 🤖 IAs integradas (v4) — grátis e sem chave de API

O app divide o trabalho entre **4 agentes** e vários provedores gratuitos:

| Agente | Faz o quê |
|---|---|
| 💬 **Assistente** (avatar: onda sonora, robozinho, nuvem ou orbe) | Conversa por **voz, texto ou toques**, navega pelo app, controla o cronômetro e **observa o uso** para oferecer ajuda quando você trava ou algo dá errado |
| 🏋️ **Coach de Treino** | Cria planos (inclusive a partir de **fotos dos seus equipamentos e do local**) e mostra **vídeos animados de execução** de cada exercício (dá para baixar o vídeo) |
| 🥗 **Nutri IA** | Monta **marmitas** por objetivo, orçamento e o que você tem em casa (com lista de compras e modo de preparo), calcula **macros pela foto do prato** e mantém um **diário alimentar** |
| 👁️ **Visão** | Lê fotos de equipamentos e pratos |

| Provedor | Custo | O que oferece |
|---|---|---|
| 🧠 Motor local | Grátis, offline, ilimitado | Navegação, comandos, vídeos de execução, marmitas, macros, treinos |
| ⚡ IA Turbo (Puter.js) | Conta Puter grátis (sem chave) | Conversa avançada + **análise de fotos** no celular |
| 💻 Gemini Nano | Grátis, no próprio Chrome de computador | Conversa e fotos offline (PCs compatíveis) |
| 🌐 Pollinations | Grátis, sem conta | Conversa por texto (fila de ~30 s entre pedidos) |

### 🎙️ Comandos de voz (exemplos)

- **Segure o botão do assistente** em qualquer tela para falar; solte para enviar. Um toque rápido abre o painel.
- "toca a rádio" → lista numerada → diga ou digite **"3"** · "rádio rock" · "próxima rádio" · "parar rádio"
- "treino livre cardio" → **só abre** — quem inicia é você (▶ ou "começar"). Para iniciar junto: "treino livre cardio **e já começa**" / "**em 5 segundos**"
- **Clica em qualquer botão**: "clica em salvar", "aperta evolução", "ativa vibração" · "o que tem nesta tela" lista os botões numerados
- **Preenche campos**: "digita 80 no peso", "meu peso é 82" · "rola para baixo" · "voltar"
- "fiz 10 com 40 quilos" · "aparelho ocupado" · "anilhas para 80 quilos" · "evolução" · "check-in" · "entrar com Google" · "trocar perfil"
- "começar em 10 segundos" · "descanso de 90 segundos" · "meta de 8 séries" · "pular descanso" · "+15"
- "rotina de quarta" · "ajustes de alertas" · "como faz supino" · "bebi água" · "marmitas" · "foto do prato"
- "trocar tema" / "tema aleatório" / "efeito de fundo" · "vira robô / gato / alien / fantasma / halter / coração / olho" · "seu nome agora é Luna"
- Não lembra o nome? Fale do seu jeito ("calendário de treino", "marmitinha") — ele entende ou mostra **opções parecidas numeradas**.
- **Assistente responde e faz de tudo**: "que horas são" · "que dia é hoje" · "previsão do tempo" / "previsão em Recife" / "vai chover?" · "me motiva" / "frase do dia" (sempre uma diferente) · "meu resumo do dia" (bom dia profissional com data, treino e motivação) · pergunte qualquer coisa (IA responde) ou peça qualquer ação do app por voz/texto
- "o que posso falar" → todas as categorias de comandos

## 🔐 Login com Google (configuração única)

O login usa o Google Identity Services e guarda os dados no Google Drive de cada usuário (escopo `drive.appdata`, uma pasta oculta que só o app enxerga) — não precisa de servidor nem banco de dados.

1. Acesse **https://console.cloud.google.com** → crie um projeto (ex.: *Marcodom GYM*).
2. **APIs e serviços → Biblioteca** → ative a **Google Drive API**.
3. **Tela de consentimento OAuth** → tipo *Externo* → preencha nome do app e e-mail → em *Escopos* adicione `.../auth/drive.appdata` → **Publicar app** (para qualquer pessoa poder entrar).
4. **Credenciais → Criar credenciais → ID do cliente OAuth → Aplicativo da Web**.
   Em **Origens JavaScript autorizadas** adicione:
   - `https://marcodom3770.github.io`
   - `https://SEU-APP.up.railway.app` (domínio do Railway)
   - `http://localhost:8080` (para testes)
5. Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`) e cole em **`config.js`** → `googleClientId`. Faça commit — pronto.

> O ID do cliente é público (não é senha), pode ir no repositório. Sem ele o app continua funcionando com perfis locais.
> A IA Turbo (Puter) tem login próprio: logo após entrar com Google o app oferece ativá-la com um toque.

## 🎨 Temas

18 temas prontos e personalização total em **⚙️ Ajustes → 🎨 Tema** (ou pelo botão 🎨 na tela inicial):

- **Temas prontos:** Matrix, Tempestade, Chuva de Cores, Ondas do Mar, Inferno, Nevasca, Galáxia, Aurora, Synthwave, Batimento, Rede Neural, Colmeia, Bokeh, Radioativo, Dia Claro, Minimal Claro, AMOLED Puro e Ouro Noturno
- **Modo de cor:** Escuro, Claro, AMOLED (preto puro) ou Automático (segue o sistema)
- **11 paletas** + paleta **personalizada** (5 cores escolhidas por você)
- **15 efeitos de fundo animados:** Matrix, Tempestade (com relâmpagos), Chuva de Cores, Ondas, Hiperespaço, Fogo & Brasas, Neve, Aurora Boreal, Synthwave Grid, Batimento (ECG), Rede Neural, Colmeia Hex, Bokeh, Vaga-lumes ou sem efeito
- Intensidade, velocidade, escurecimento do fundo, cor do efeito (inclusive arco-íris), fonte, tamanho da interface, cantos retos/suaves/redondos, glitch, brilho neon, reduzir animações e modo economia de bateria (30 FPS)

## ⚙️ Ajustes

Tudo é salvo automaticamente: tempos e metas, alertas (bipe crescente, timbre, volume), vibração, falas motivacionais, notificações com o app em segundo plano, tamanho do copo, lembrete de água, peso para cálculo de calorias, animação de inicialização, formato do relógio, manter tela ligada, confirmação ao sair do treino, **backup/restauração em arquivo** e reset.

⌨️ **Atalhos no cronômetro:** `Espaço` inicia/pausa · `R` reinicia · `↑`/`↓` ±15s · `→` pula descanso · `Esc` volta

---

## 🚀 Deploy no Railway

O projeto já está pronto para o Railway (servidor Node.js sem dependências em `server.js`).

1. Acesse [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub repo**
2. Escolha o repositório **`marcodom3770/gymtimer`**
3. O Railway detecta Node.js e roda `npm start` automaticamente (a porta vem da variável `PORT`)
4. Em **Settings → Networking**, clique em **Generate Domain** para ganhar o link público
5. *(Opcional)* Em **Settings → Deploy → Healthcheck Path**, use `/health`

Cada `git push` na branch `main` faz um novo deploy automático.

### Rodar localmente

```bash
npm start          # http://localhost:3000
PORT=8080 npm start
```

## 📁 Estrutura

```
index.html              → app principal (HTML + CSS + JS)
ia.js                   → hub de IAs e agentes
assistente.js           → assistente com avatar, voz e ajuda proativa
demos.js                → vídeos animados de execução dos exercícios
nutri.js                → marmitas, macros por foto e diário alimentar
treino-pro.js           → cargas, progressão, recordes, check-in, substitutos, ferramentas e evolução
conta.js                → login Google, sincronização no Drive e perfis
config.js               → configuração do administrador (ID do cliente Google)
v4.css                  → estilos dos módulos v4
sw.js                   → service worker (offline + avisos de atualização)
manifest.json           → PWA (nome, ícones, atalhos)
icon.svg / icon-*.png   → ícones do app
server.js               → servidor estático para o Railway
package.json            → script de inicialização (npm start)
```

Os dados ficam salvos **no próprio aparelho** (localStorage) e, com login Google, também no **seu Google Drive**. Use **Ajustes → Dados → Exportar** para fazer backup.
