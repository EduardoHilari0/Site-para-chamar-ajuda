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
function gravar(chave, valor) { localStorage.setItem(chave, JSON.stringify(valor)); }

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
function falar(texto) {
  if (!("speechSynthesis" in window)) { alertaSuave("Este aparelho não consegue ler em voz alta."); return; }
  speechSynthesis.cancel();
  const fala = new SpeechSynthesisUtterance(texto.replace(/\(.*?\)/g, ""));
  fala.lang = "pt-BR";
  fala.rate = 0.9;
  const voz = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith("pt"));
  if (voz) fala.voice = voz;
  speechSynthesis.speak(fala);
}
function alertaSuave(txt) { $("#saudacao").textContent = txt; }

/* ---------- Janelas ---------- */
$$("[data-fechar]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
$$("dialog").forEach(d => d.addEventListener("close", () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }));

/* ---------- Ligações: 190, 192, 193 ---------- */
function abrirLigacao({ numero, servico, mapa = false }) {
  $("#lig-titulo").textContent = numero ? `${servico} — ${numero}` : servico;
  $("#lig-roteiro").textContent = roteiroLigacao(servico);
  const ligar = $("#lig-ligar");
  ligar.hidden = !numero;
  if (numero) { ligar.href = `tel:${numeroLigacao(numero)}`; ligar.textContent = `📞 Ligar agora para ${numero}`; }
  const linkMapaHosp = $("#lig-mapa");
  linkMapaHosp.hidden = !mapa;
  if (mapa) {
    linkMapaHosp.href = posicao
      ? `https://www.google.com/maps/search/hospital/@${posicao.lat},${posicao.lng},14z`
      : "https://www.google.com/maps/search/hospital+perto+de+mim";
  }
  $("#dlg-ligacao").showModal();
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
  if (contatos.length) {
    const sms = document.createElement("a");
    sms.className = "botao-medio cinza";
    sms.href = `sms:${contatos.map(c => numeroLigacao(c.telefone)).join(",")}?body=${enc}`;
    sms.textContent = "✉️ Mandar por SMS (sem internet)";
    lista.append(sms);
  }
  $("#wpp-previa").textContent = texto;
  $("#dlg-whatsapp").showModal();
}
$("#btn-whatsapp").addEventListener("click", abrirWhatsApp);

/* ---------- Câmera: tirar foto e compartilhar ---------- */
let fluxo = null, fotoBlob = null;
async function abrirCamera() {
  const dlg = $("#dlg-camera");
  resetCamera();
  dlg.showModal();
  if (!navigator.mediaDevices?.getUserMedia) { $("#cam-status").textContent = "Este navegador não permite usar a câmera."; return; }
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    const v = $("#cam-video");
    v.srcObject = fluxo;
    await v.play();
    $("#cam-status").textContent = "Aponte a câmera e toque em “Tirar foto”.";
  } catch {
    $("#cam-status").textContent = "Não foi possível abrir a câmera. Verifique se o site tem permissão.";
  }
  if (!posicao) buscarLocalizacao(6000);
}
function pararCamera() { fluxo?.getTracks().forEach(t => t.stop()); fluxo = null; }
function resetCamera() {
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
$("#cam-repetir").addEventListener("click", () => { resetCamera(); if (!fluxo) abrirCamera(); });

$("#cam-tirar").addEventListener("click", () => {
  const v = $("#cam-video");
  if (!v.videoWidth) return;
  const c = $("#cam-canvas");
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext("2d").drawImage(v, 0, 0);
  c.toBlob(b => {
    fotoBlob = b;
    $("#cam-foto").src = URL.createObjectURL(b);
    $("#cam-foto").hidden = false;
    v.hidden = true;
    $("#cam-tirar").hidden = true;
    $("#cam-enviar").hidden = false;
    $("#cam-repetir").hidden = false;
  }, "image/jpeg", 0.85);
});

$("#cam-enviar").addEventListener("click", async () => {
  if (!fotoBlob) return;
  const arquivo = new File([fotoBlob], "pedido-de-ajuda.jpg", { type: "image/jpeg" });
  const texto = mensagemWhatsApp();
  // No celular, o "Compartilhar" do sistema deixa escolher o WhatsApp e já leva foto + texto.
  if (navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], text: texto, title: "Pedido de ajuda" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  // Computador ou navegador antigo: baixa a foto e abre o WhatsApp com o texto para anexar.
  const a = document.createElement("a");
  a.href = URL.createObjectURL(fotoBlob); a.download = arquivo.name; a.click();
  $("#cam-status").textContent = "A foto foi salva. Anexe a foto na conversa do WhatsApp que vai abrir.";
  $("#dlg-camera").close();
  abrirWhatsApp();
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

/* ---------- Início ---------- */
desenharContatos();
atualizarTopo();
// Pede a localização logo ao abrir, para não perder tempo na hora da emergência.
buscarLocalizacao();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
