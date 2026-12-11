# Socorro Fácil

**Acesse:** https://eduardohilari0.github.io/Site-para-chamar-ajuda/

Site simples, com botões grandes e alto contraste, para idosos ou pessoas que precisam pedir ajuda rápido.

## O que ele faz

- **Ajuda** (tela principal)
  - **Avisar família pelo WhatsApp**: abre o WhatsApp com uma mensagem pronta com nome, idade, endereço, link da localização no mapa, necessidade, saúde e telefone. Também tem opção por SMS.
  - **Polícia 190, SAMU 192, Bombeiros 193**: mostra um roteiro em letras grandes do que falar na ligação (nome, endereço, situação) e um botão **Ligar agora**. O botão **Ler em voz alta** fala o roteiro pelo celular.
  - **Hospital**: liga para o hospital de preferência (se cadastrado) ou mostra hospitais perto no mapa.
  - **Tirar foto e enviar**: usa a câmera para tirar uma foto e compartilhar junto com a mensagem (no celular, pelo botão Compartilhar do sistema).
- **Meus dados**: nome, idade, endereço, referência, necessidade, saúde e hospital. Usado pela polícia e pela ambulância.
- **Contatos**: o telefone de quem envia e a lista de quem recebe a mensagem.

## Funciona em quais aparelhos

| Aparelho | Navegador | Observação |
|---|---|---|
| Android 8+ | Chrome, Samsung Internet, Firefox, Edge | Tudo funciona; dá para instalar pelo botão "Colocar na tela inicial". |
| iPhone/iPad (iOS 13+) | Safari, Chrome | Tudo funciona; instale em Compartilhar → Adicionar à Tela de Início. Em iOS abaixo de 15.4 as janelas viram tela cheia. |
| Windows, Mac, Linux | Chrome, Edge, Firefox, Safari | WhatsApp abre o WhatsApp Web/Desktop. O botão de ligar só disca se o computador tiver app de telefone; por isso aparece o número em destaque. |

Quando algo não existe no aparelho, o site usa um plano B:
- **Câmera**: se não der para abrir a câmera ao vivo, usa a câmera do sistema ou a galeria.
- **Enviar foto**: se o aparelho não tiver "Compartilhar", a foto é salva e o WhatsApp abre com o texto para anexar.
- **SMS**: o link muda entre iPhone e Android, que escrevem diferente.
- **Voz**: se não houver voz em português ou leitura em voz alta, o site avisa para ler o texto.
- **Salvar dados**: se o navegador bloquear (modo anônimo), o site avisa.

## Privacidade

Tudo fica guardado **só no aparelho** (localStorage do navegador). Nada é enviado para servidor nenhum. A mensagem só sai quando a pessoa toca em enviar no WhatsApp/SMS.

## Limites honestos

- Um site não consegue fazer uma ligação automática que fala sozinha com o 190/192. Por isso o site mostra o roteiro e pode lê-lo em voz alta no viva-voz.
- A câmera e a localização precisam de HTTPS (o GitHub Pages já usa) e da permissão do usuário.

## Publicar no GitHub Pages

1. Envie estes arquivos para um repositório no GitHub.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.
4. No celular, abra o link e use **Adicionar à tela inicial** para virar um "aplicativo".

## Rodar no computador

```bash
python3 -m http.server 8000
```
Abra http://localhost:8000
