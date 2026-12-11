/* Socorro Fácil — tudo roda no navegador; nenhum dado sai do aparelho
   a não ser pela mensagem que a própria pessoa decide enviar. */
"use strict";

const CHAVES = { dados: "sf_dados", remetente: "sf_remetente", contatos: "sf_contatos" };
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

/* ---------- Armazenamento local ---------- */
function ler(chave, padrao) {
  try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; }
  catch { return padrao; }
}
function gravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
  catch { alertaSuave("Não deu para salvar neste navegador (modo anônimo?). Use o navegador normal."); return false; }
}

/* ---------- Sistema do aparelho ---------- */
const UA = navigator.userAgent || "";
// iPadOS 13+ se apresenta como Mac, mas tem tela de toque.
const EH_IOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const EH_ANDROID = /Android/i.test(UA);
const EH_CELULAR = EH_IOS || EH_ANDROID || /Mobi/i.test(UA);

/* ---------- Telefones ---------- */
// wa.me exige só dígitos com código do país. Se a pessoa digitar só DDD + número, põe 55 (Brasil).
function numeroWhatsApp(tel) {
  let d = String(tel || "").replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d;
}
function numeroLigacao(tel) { return String(tel || "").replace(/[^\d+]/g, ""); }

/* ---------- Abas ---------- */
function abrirAba(idPainel) {
  $$(".aba").forEach(p => { const ativo = p.id === idPainel; p.hidden = !ativo; p.classList.toggle("ativa", ativo); });
  $$('[role="tab"]').forEach(t => t.setAttribute("aria-selected", String(t.getAttribute("aria-controls") === idPainel)));
  window.scrollTo(0, 0);
}
$$('[role="tab"]').forEach(t => t.addEventListener("click", () => abrirAba(t.getAttribute("aria-controls"))));
$$("[data-ir]").forEach(b => b.addEventListener("click", () => abrirAba(b.dataset.ir)));

/* ---------- Localização ---------- */
let posicao = null; // { lat, lng, precisao }
function buscarLocalizacao(espera = 8000) {
  return new Promise(resolve => {
    if (!("geolocation" in navigator)) { mostrarLocal("📍 Este aparelho não informa localização."); return resolve(posicao); }
    const fim = setTimeout(() => resolve(posicao), espera); // não trava o pedido de ajuda
    navigator.geolocation.getCurrentPosition(
      p => {
        posicao = { lat: p.coords.latitude, lng: p.coords.longitude, precisao: Math.round(p.coords.accuracy) };
        mostrarLocal(`📍 Localização encontrada (precisão de ${posicao.precisao} m).`);
        clearTimeout(fim); resolve(posicao);
      },
      () => { mostrarLocal("📍 Localização não permitida. A mensagem vai só com o endereço."); clearTimeout(fim); resolve(posicao); },
      { enableHighAccuracy: true, timeout: espera, maximumAge: 5 * 60 * 1000 }
    );
  });
}
function mostrarLocal(txt) { $("#status-local").textContent = txt; }
function linkMapa() { return posicao ? `https://maps.google.com/?q=${posicao.lat.toFixed(6)},${posicao.lng.toFixed(6)}` : ""; }

/* ---------- Textos da mensagem e do roteiro ---------- */
function mensagemWhatsApp() {
  const d = ler(CHAVES.dados, {});
  const r = ler(CHAVES.remetente, {});
  const linhas = ["🆘 PEDIDO DE AJUDA"];
  if (d.nome) linhas.push(`Sou ${d.nome}${d.idade ? `, ${d.idade} anos` : ""}. Preciso de ajuda agora.`);
  else linhas.push("Preciso de ajuda agora.");
  if (d.endereco) linhas.push(`Endereço: ${d.endereco}`);
  if (d.referencia) linhas.push(`Referência: ${d.referencia}`);
  if (posicao) linhas.push(`Localização no mapa: ${linkMapa()}`);
  if (d.necessidade) linhas.push(`Minha situação: ${d.necessidade}`);
  if (d.saude) linhas.push(`Saúde: ${d.saude}`);
  if (r.telefone) linhas.push(`Me ligue: ${r.telefone}`);
  return linhas.join("\n");
}

function roteiroLigacao(servico) {
  const d = ler(CHAVES.dados, {});
  const r = ler(CHAVES.remetente, {});
  const pedido = { "Polícia": "Preciso da polícia", "SAMU (ambulância)": "Preciso de uma ambulância", "Bombeiros": "Preciso dos bombeiros" }[servico] || "Preciso de ajuda";
  const partes = [`Alô, ${pedido.toLowerCase()} urgente.`];
  if (d.nome) partes.push(`Meu nome é ${d.nome}${d.idade ? `, tenho ${d.idade} anos` : ""}.`);
  if (d.endereco) partes.push(`Estou no endereço: ${d.endereco}.`);
  if (d.referencia) partes.push(`Ponto de referência: ${d.referencia}.`);
  if (d.necessidade) partes.push(`Minha situação: ${d.necessidade}.`);
  if (d.saude) partes.push(`Saúde: ${d.saude}.`);
  if (r.telefone) partes.push(`Meu telefone é ${r.telefone}.`);
  if (!d.nome && !d.endereco) partes.push("(Preencha a aba “Meus dados” para este texto ficar completo.)");
  return partes.join("\n");
}

/* ---------- Voz (lê o roteiro em voz alta) ---------- */
// Chrome e Android carregam as vozes depois; o iPhone já tem. Guardamos a melhor voz em português.
let vozPt = null;
function escolherVoz() {
  if (!("speechSynthesis" in window)) return;
  const vozes = speechSynthesis.getVoices();
  vozPt = vozes.find(v => /pt[-_]BR/i.test(v.lang)) || vozes.find(v => /^pt/i.test(v.lang)) || null;
}
if ("speechSynthesis" in window) {
  escolherVoz();
  speechSynthesis.addEventListener?.("voiceschanged", escolherVoz);
}
function falar(texto) {
  const aviso = $("#lig-aviso-voz");
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance !== "function") {
    aviso.textContent = "Este navegador não lê em voz alta. Leia o texto acima.";
    return;
  }
  speechSynthesis.cancel();
  const fala = new SpeechSynthesisUtterance(texto.replace(/\(.*?\)/g, ""));
  fala.lang = "pt-BR";
  fala.rate = 0.9;
  if (!vozPt) escolherVoz();
  if (vozPt) fala.voice = vozPt;
  aviso.textContent = vozPt ? "" : "Sem voz em português instalada: pode sair com sotaque de outra língua.";
  // Chrome às vezes trava a fila se cancel e speak vêm juntos.
  setTimeout(() => speechSynthesis.speak(fala), 50);
}
function alertaSuave(txt) { $("#saudacao").textContent = txt; }

/* ---------- Janelas ---------- */
// <dialog> só existe no Safari 15.4+. Em aparelhos mais antigos, simula com o atributo "open".
const TEM_DIALOG = typeof HTMLDialogElement === "function" && "showModal" in HTMLDialogElement.prototype;
if (!TEM_DIALOG) document.documentElement.classList.add("sem-dialog");
function abrirJanela(dlg) {
  if (TEM_DIALOG) { if (!dlg.open) dlg.showModal(); }
  else { dlg.setAttribute("open", ""); window.scrollTo(0, 0); }
}
function fecharJanela(dlg) {
  if (TEM_DIALOG) dlg.close();
  else { dlg.removeAttribute("open"); dlg.dispatchEvent(new Event("close")); }
}
$$("[data-fechar]").forEach(b => b.addEventListener("click", () => fecharJanela(b.closest("dialog"))));
$$("dialog").forEach(d => d.addEventListener("close", () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }));

/* ---------- Ligações: 190, 192, 193 ---------- */
function abrirLigacao({ numero, servico, mapa = false }) {
  $("#lig-titulo").textContent = numero ? `${servico} — ${numero}` : servico;
  $("#lig-roteiro").textContent = roteiroLigacao(servico);
  const ligar = $("#lig-ligar");
  ligar.hidden = !numero;
  if (numero) { ligar.href = `tel:${numeroLigacao(numero)}`; ligar.textContent = `📞 Ligar agora para ${numero}`; }
  $("#lig-aviso-pc").hidden = EH_CELULAR || !numero;
  $("#lig-aviso-pc").textContent = `No computador o botão pode não discar. Ligue de um telefone para ${numero}.`;
  $("#lig-aviso-voz").textContent = "";
  const linkMapaHosp = $("#lig-mapa");
  linkMapaHosp.hidden = !mapa;
  if (mapa) {
    linkMapaHosp.href = posicao
      ? `https://www.google.com/maps/search/hospital/@${posicao.lat},${posicao.lng},14z`
      : "https://www.google.com/maps/search/hospital+perto+de+mim";
  }
  abrirJanela($("#dlg-ligacao"));
}
$$("[data-ligar]").forEach(b => b.addEventListener("click", () => abrirLigacao({ numero: b.dataset.ligar, servico: b.dataset.servico })));
$("#lig-falar").addEventListener("click", () => falar($("#lig-roteiro").textContent));

$("#btn-hospital").addEventListener("click", () => {
  const d = ler(CHAVES.dados, {});
  abrirLigacao({ numero: d.hospitalTel || "", servico: d.hospitalNome || "Hospital", mapa: true });
});

/* ---------- WhatsApp ---------- */
async function abrirWhatsApp() {
  if (!posicao) { mostrarLocal("📍 Buscando localização…"); await buscarLocalizacao(6000); }
  const texto = mensagemWhatsApp();
  const enc = encodeURIComponent(texto);
  const lista = $("#wpp-lista");
  lista.replaceChildren();
  const contatos = ler(CHAVES.contatos, []);
  contatos.forEach(c => {
    const a = document.createElement("a");
    a.className = "botao-medio whatsapp";
    a.href = `https://wa.me/${numeroWhatsApp(c.telefone)}?text=${enc}`;
    a.target = "_blank"; a.rel = "noopener";
    a.textContent = `💬 ${c.nome}`;
    lista.append(a);
  });
  // Sem contato salvo: o WhatsApp abre para a pessoa escolher a conversa.
  const outro = document.createElement("a");
  outro.className = "botao-medio cinza";
  outro.href = `https://wa.me/?text=${enc}`;
  outro.target = "_blank"; outro.rel = "noopener";
  outro.textContent = contatos.length ? "Escolher outra pessoa no WhatsApp" : "💬 Escolher a pessoa no WhatsApp";
  lista.append(outro);
  if (contatos.length && EH_CELULAR) {
    const sms = document.createElement("a");
    sms.className = "botao-medio cinza";
    const nums = contatos.map(c => numeroLigacao(c.telefone));
    // iPhone e Android escrevem o link de SMS de jeitos diferentes.
    sms.href = EH_IOS
      ? (nums.length > 1 ? `sms:/open?addresses=${nums.join(",")}&body=${enc}` : `sms:${nums[0]}&body=${enc}`)
      : `sms:${nums.join(EH_ANDROID ? "," : ";")}?body=${enc}`;
    sms.textContent = "✉️ Mandar por SMS (sem internet)";
    lista.append(sms);
  }
  $("#wpp-previa").textContent = texto;
  $("#wpp-aviso").textContent = "";
  abrirJanela($("#dlg-whatsapp"));
}
$("#btn-whatsapp").addEventListener("click", abrirWhatsApp);

/* ---------- Câmera: tirar foto e compartilhar ---------- */
let fluxo = null, fotoBlob = null;
async function abrirCamera() {
  const dlg = $("#dlg-camera");
  resetCamera();
  abrirJanela(dlg);
  if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) { usarSeletorFoto(); return; }
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    const v = $("#cam-video");
    v.srcObject = fluxo;
    await v.play();
    $("#cam-status").textContent = "Aponte a câmera e toque em “Tirar foto”.";
  } catch {
    $("#cam-status").textContent = "Não foi possível abrir a câmera aqui. Toque em “Abrir câmera do aparelho”.";
    $("#cam-video").hidden = true;
    $("#cam-tirar").hidden = true;
  }
  if (!posicao) buscarLocalizacao(6000);
}
// Plano B que funciona em todo celular: o campo de arquivo com "capture" abre a câmera do sistema.
function usarSeletorFoto() {
  $("#cam-video").hidden = true;
  $("#cam-tirar").hidden = true;
  $("#cam-status").textContent = "Toque em “Abrir câmera do aparelho” para tirar a foto.";
}
function fotoEscolhida(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  pararCamera();
  mostrarFoto(f);
  e.target.value = "";
}
$("#cam-arquivo").addEventListener("change", fotoEscolhida);
$("#cam-galeria").addEventListener("change", fotoEscolhida);
function mostrarFoto(blob) {
  fotoBlob = blob;
  $("#cam-foto").src = URL.createObjectURL(blob);
  $("#cam-foto").hidden = false;
  $("#cam-video").hidden = true;
  $("#cam-tirar").hidden = true;
  $("#cam-enviar").hidden = false;
  $("#cam-repetir").hidden = false;
  $("#cam-status").textContent = "";
}
function pararCamera() { fluxo?.getTracks().forEach(t => t.stop()); fluxo = null; }
function resetCamera() {
  pararCamera();
  fotoBlob = null;
  $("#cam-video").hidden = false;
  $("#cam-foto").hidden = true;
  $("#cam-tirar").hidden = false;
  $("#cam-enviar").hidden = true;
  $("#cam-repetir").hidden = true;
  $("#cam-status").textContent = "";
}
$("#btn-camera").addEventListener("click", abrirCamera);
$("#dlg-camera").addEventListener("close", pararCamera);
$("#cam-repetir").addEventListener("click", () => abrirCamera());

$("#cam-tirar").addEventListener("click", () => {
  const v = $("#cam-video");
  if (!v.videoWidth) return;
  const c = $("#cam-canvas");
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext("2d").drawImage(v, 0, 0);
  c.toBlob(b => { if (b) { mostrarFoto(b); pararCamera(); } }, "image/jpeg", 0.85);
});

$("#cam-enviar").addEventListener("click", async () => {
  if (!fotoBlob) return;
  const tipo = fotoBlob.type || "image/jpeg";
  const nome = "pedido-de-ajuda." + (tipo.split("/")[1] || "jpg").replace("jpeg", "jpg");
  let arquivo = fotoBlob;
  try { arquivo = new File([fotoBlob], nome, { type: tipo }); } catch { /* navegadores antigos */ }
  const texto = mensagemWhatsApp();
  // No celular, o "Compartilhar" do sistema deixa escolher o WhatsApp e já leva foto + texto.
  if (arquivo instanceof File && navigator.share && navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], text: texto, title: "Pedido de ajuda" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  // Computador ou navegador antigo: baixa a foto e abre o WhatsApp com o texto para anexar.
  const a = document.createElement("a");
  a.href = URL.createObjectURL(fotoBlob); a.download = nome;
  document.body.append(a); a.click(); a.remove();
  fecharJanela($("#dlg-camera"));
  await abrirWhatsApp();
  $("#wpp-aviso").textContent = "📷 A foto foi salva no aparelho. Depois de abrir a conversa, toque no clipe 📎 e anexe a foto.";
});

/* ---------- Formulários ---------- */
function preencher(form, dados) {
  Object.entries(dados).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
}
function confirmarSalvo(form, txt = "✅ Salvo!") {
  const p = $(".salvo", form);
  p.textContent = txt;
  setTimeout(() => (p.textContent = ""), 3000);
}

const formDados = $("#form-dados");
preencher(formDados, ler(CHAVES.dados, {}));
formDados.addEventListener("submit", e => {
  e.preventDefault();
  gravar(CHAVES.dados, Object.fromEntries(new FormData(formDados)));
  confirmarSalvo(formDados);
  atualizarTopo();
});

const formRem = $("#form-remetente");
preencher(formRem, ler(CHAVES.remetente, {}));
formRem.addEventListener("submit", e => {
  e.preventDefault();
  gravar(CHAVES.remetente, Object.fromEntries(new FormData(formRem)));
  confirmarSalvo(formRem);
});

function desenharContatos() {
  const ul = $("#lista-contatos");
  ul.replaceChildren();
  const contatos = ler(CHAVES.contatos, []);
  if (!contatos.length) {
    const li = document.createElement("li");
    li.textContent = "Nenhum contato ainda. Adicione abaixo.";
    ul.append(li);
    return;
  }
  contatos.forEach((c, i) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = `${c.nome} — ${c.telefone}`;
    const rem = document.createElement("button");
    rem.type = "button";
    rem.textContent = "Remover";
    rem.setAttribute("aria-label", `Remover ${c.nome}`);
    rem.addEventListener("click", () => {
      const lista = ler(CHAVES.contatos, []);
      lista.splice(i, 1);
      gravar(CHAVES.contatos, lista);
      desenharContatos();
    });
    li.append(span, rem);
    ul.append(li);
  });
}
$("#form-contato").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  const novo = { nome: f.elements.nome.value.trim(), telefone: f.elements.telefone.value.trim() };
  if (numeroWhatsApp(novo.telefone).length < 12) { f.elements.telefone.setCustomValidity("Digite o número com DDD."); f.reportValidity(); return; }
  gravar(CHAVES.contatos, [...ler(CHAVES.contatos, []), novo]);
  f.reset();
  desenharContatos();
});
$("#form-contato").elements.telefone.addEventListener("input", e => e.target.setCustomValidity(""));

function atualizarTopo() {
  const d = ler(CHAVES.dados, {});
  $("#aviso-dados").hidden = Boolean(d.nome && d.endereco);
  $("#saudacao").textContent = d.nome ? `Olá, ${d.nome.split(" ")[0]}! Toque em um botão para pedir ajuda.` : "Toque em um botão para pedir ajuda.";
  $("#hospital-sub").textContent = d.hospitalTel ? `ligar ${d.hospitalNome || d.hospitalTel}` : "ver o mais perto";
}

/* ---------- Instalar na tela inicial ---------- */
const JA_INSTALADO = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
let pedidoInstalar = null;
window.addEventListener("beforeinstallprompt", e => { // Android e computador com Chrome/Edge
  e.preventDefault();
  pedidoInstalar = e;
  $("#btn-instalar").hidden = false;
});
$("#btn-instalar").addEventListener("click", async () => {
  if (pedidoInstalar) { pedidoInstalar.prompt(); await pedidoInstalar.userChoice; pedidoInstalar = null; $("#btn-instalar").hidden = true; }
});
if (EH_IOS && !JA_INSTALADO) $("#dica-ios").hidden = false; // iPhone não tem botão: só pelo menu Compartilhar

/* ---------- Início ---------- */
desenharContatos();
atualizarTopo();
// Pede a localização logo ao abrir, para não perder tempo na hora da emergência.
buscarLocalizacao();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
