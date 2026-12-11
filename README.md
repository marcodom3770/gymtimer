# 🏋️ Marcodom GYM

App de treino completo (PWA) — funciona no navegador, pode ser instalado no celular e roda offline.

**Versão 3.0.0** · Desenvolvido por Marcos Roberto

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
| 🗣️ **Voz** | Narração motivacional (Google/nativa/bipe) com volume, velocidade e tom ajustáveis |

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
index.html              → app completo (HTML + CSS + JS)
sw.js                   → service worker (offline + avisos de atualização)
manifest.json           → PWA (nome, ícones, atalhos)
icon.svg / icon-*.png   → ícones do app
server.js               → servidor estático para o Railway
package.json            → script de inicialização (npm start)
```

Os dados ficam salvos **no próprio aparelho** (localStorage). Use **Ajustes → Dados → Exportar** para fazer backup.
